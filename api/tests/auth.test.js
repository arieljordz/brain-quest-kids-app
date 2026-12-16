'use strict';
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const request = require('supertest');
const { createApp } = require('../src/app');
const Parent = require('../src/models/Parent');
const RefreshToken = require('../src/models/RefreshToken');
const { hashToken } = require('../src/services/tokenService');
const { CURRENT_CONSENT_VERSION } = require('../src/config/constants');
const { startTestDb, stopTestDb } = require('./helpers/testDb');
const { testConfig } = require('./helpers/testConfig');

// High auth limit here; the rate-limit tests at the bottom build their own apps.
const config = testConfig({ AUTH_RATE_LIMIT_MAX: '1000' });
const app = createApp(config);

const PASSWORD = 'lantern-crystal-42';
let counter = 0;
const newParent = (overrides = {}) => ({
  name: 'Sam',
  email: `sam${++counter}@example.com`,
  password: PASSWORD,
  isAdultConfirmed: true,
  consentVersion: CURRENT_CONSENT_VERSION,
  ...overrides,
});

const register = (body = newParent()) => request(app).post('/api/v1/auth/register').send(body);
const login = (email, password = PASSWORD) =>
  request(app).post('/api/v1/auth/login').send({ email, password });
const refresh = (refreshToken) => request(app).post('/api/v1/auth/refresh').send({ refreshToken });
const me = (accessToken) =>
  request(app).get('/api/v1/me').set('Authorization', `Bearer ${accessToken}`);

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(async () => {
  await Parent.deleteMany({});
  await RefreshToken.deleteMany({});
});

describe('POST /auth/register', () => {
  it('creates a parent and returns tokens and public fields only', async () => {
    const res = await register(newParent({ email: '  Sam.Parent@Example.COM ' }));
    expect(res.status).toBe(201);
    expect(res.body.parent).toEqual({
      id: expect.any(String),
      name: 'Sam',
      email: 'sam.parent@example.com',
    });
    expect(typeof res.body.accessToken).toBe('string');
    expect(typeof res.body.refreshToken).toBe('string');
    expect(JSON.stringify(res.body)).not.toContain(PASSWORD);
  });

  it('stores a bcrypt hash, the adult confirmation and the consent record', async () => {
    const res = await register();
    const doc = await Parent.findById(res.body.parent.id).lean();
    expect(doc.passwordHash).toMatch(/^\$2[aby]\$/);
    expect(doc.passwordHash).not.toContain(PASSWORD);
    expect(doc.isAdultConfirmed).toBe(true);
    expect(doc.consent.version).toBe(CURRENT_CONSENT_VERSION);
    expect(doc.consent.acceptedAt).toBeInstanceOf(Date);
  });

  it('stores refresh tokens only as hashes', async () => {
    const res = await register();
    const stored = await RefreshToken.find({}).lean();
    expect(stored).toHaveLength(1);
    expect(stored[0].tokenHash).toBe(hashToken(res.body.refreshToken));
    expect(JSON.stringify(stored)).not.toContain(res.body.refreshToken);
  });

  it('rejects a duplicate email regardless of case with 409', async () => {
    await register(newParent({ email: 'dup@example.com' }));
    const res = await register(newParent({ email: 'DUP@example.com' }));
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it.each([
    ['a short password', { password: 'short1' }, 'password'],
    ['a common password', { password: 'Password123' }, 'password'],
    ['no adult confirmation', { isAdultConfirmed: false }, 'isAdultConfirmed'],
    ['an old consent version', { consentVersion: '2020-01' }, 'consentVersion'],
    ['an invalid email', { email: 'not-an-email' }, 'email'],
    ['an empty name', { name: '   ' }, 'name'],
    ['an unknown field', { role: 'admin' }, 'role'],
  ])('rejects %s with 400', async (_label, overrides, field) => {
    const res = await register(newParent(overrides));
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_FAILED');
    expect(res.body.error.details.map((d) => d.field)).toContain(field);
  });
});

describe('POST /auth/login', () => {
  it('logs in with the right password, ignoring email case', async () => {
    await register(newParent({ email: 'login@example.com' }));
    const res = await login('LOGIN@example.com');
    expect(res.status).toBe(200);
    expect(res.body.parent.email).toBe('login@example.com');
    expect(typeof res.body.accessToken).toBe('string');
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    await register(newParent({ email: 'known@example.com' }));
    const wrongPassword = await login('known@example.com', 'not-the-password');
    const unknownEmail = await login('nobody@example.com', 'not-the-password');
    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body).toEqual(unknownEmail.body);
  });

  it('refuses deleted accounts with the same answer', async () => {
    const { body } = await register(newParent({ email: 'gone@example.com' }));
    await Parent.updateOne({ _id: body.parent.id }, { deletedAt: new Date() });
    const res = await login('gone@example.com');
    expect(res.status).toBe(401);
    expect(res.body).toEqual((await login('nobody@example.com')).body);
  });
});

describe('protected routes (GET /me)', () => {
  it('returns the current parent with a valid access token', async () => {
    const { body } = await register();
    const res = await me(body.accessToken);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ parent: body.parent });
  });

  it('requires a token', async () => {
    const res = await request(app).get('/api/v1/me');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('rejects a malformed token', async () => {
    const res = await me('not-a-jwt');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('says TOKEN_EXPIRED for an expired token so the app knows to refresh', async () => {
    const { body } = await register();
    const expired = jwt.sign({}, config.jwtSecret, {
      subject: body.parent.id,
      expiresIn: -10,
    });
    const res = await me(expired);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('TOKEN_EXPIRED');
  });

  it('rejects tokens signed with another secret or with no signature', async () => {
    const { body } = await register();
    const forged = jwt.sign({}, 'x'.repeat(40), { subject: body.parent.id, expiresIn: 60 });
    const unsigned = jwt.sign({ sub: body.parent.id }, null, { algorithm: 'none' });
    expect((await me(forged)).status).toBe(401);
    expect((await me(unsigned)).status).toBe(401);
  });

  it('puts only the parent ID in the access token', async () => {
    const { body } = await register();
    const payload = jwt.decode(body.accessToken);
    expect(Object.keys(payload).sort()).toEqual(['exp', 'iat', 'sub']);
    expect(payload.exp - payload.iat).toBe(15 * 60);
  });

  it('rejects a valid token for a parent that no longer exists', async () => {
    const token = jwt.sign({}, config.jwtSecret, {
      subject: new mongoose.Types.ObjectId().toString(),
      expiresIn: 60,
    });
    expect((await me(token)).status).toBe(401);
  });
});

describe('POST /auth/refresh', () => {
  it('rotates: returns a new pair and the old refresh token stops working', async () => {
    const { body } = await register();
    const res = await refresh(body.refreshToken);
    expect(res.status).toBe(200);
    expect(res.body.parent).toEqual(body.parent);
    expect(res.body.refreshToken).not.toBe(body.refreshToken);
    expect((await me(res.body.accessToken)).status).toBe(200);

    const old = await RefreshToken.findOne({ tokenHash: hashToken(body.refreshToken) });
    expect(old.revokedAt).toBeInstanceOf(Date);
    expect(old.replacedBy).toBeTruthy();
  });

  it('reusing an old refresh token ends every session of that parent', async () => {
    const { body } = await register();
    const first = await refresh(body.refreshToken);
    const otherDevice = await login(body.parent.email);

    const reuse = await refresh(body.refreshToken);
    expect(reuse.status).toBe(401);
    expect(reuse.body.error.code).toBe('UNAUTHENTICATED');

    expect((await refresh(first.body.refreshToken)).status).toBe(401);
    expect((await refresh(otherDevice.body.refreshToken)).status).toBe(401);
  });

  it('lets only one of two simultaneous refreshes with the same token succeed', async () => {
    const { body } = await register();
    const results = await Promise.all([refresh(body.refreshToken), refresh(body.refreshToken)]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 401]);
  });

  it('rejects unknown and expired refresh tokens', async () => {
    expect((await refresh('made-up-token')).status).toBe(401);

    const { body } = await register();
    await RefreshToken.updateOne(
      { tokenHash: hashToken(body.refreshToken) },
      { expiresAt: new Date(Date.now() - 1000) },
    );
    expect((await refresh(body.refreshToken)).status).toBe(401);
  });

  it('requires a refresh token in the body', async () => {
    const res = await request(app).post('/api/v1/auth/refresh').send({});
    expect(res.status).toBe(400);
  });
});

describe('POST /auth/logout', () => {
  it('revokes that refresh token only', async () => {
    const { body } = await register();
    const otherDevice = await login(body.parent.email);

    const res = await request(app)
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${body.accessToken}`)
      .send({ refreshToken: body.refreshToken });
    expect(res.status).toBe(204);

    expect((await refresh(body.refreshToken)).status).toBe(401);
    expect((await refresh(otherDevice.body.refreshToken)).status).toBe(200);
  });

  it("can't revoke another parent's session", async () => {
    const a = (await register()).body;
    const b = (await register()).body;
    await request(app)
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${a.accessToken}`)
      .send({ refreshToken: b.refreshToken })
      .expect(204);
    expect((await refresh(b.refreshToken)).status).toBe(200);
  });

  it('requires an access token', async () => {
    const res = await request(app).post('/api/v1/auth/logout').send({});
    expect(res.status).toBe(401);
  });
});

describe('auth rate limits (SRS §8.1)', () => {
  const limitedApp = () => createApp(testConfig({ AUTH_RATE_LIMIT_MAX: '3', TRUST_PROXY: '1' }));
  const loginFrom = (a, ip, email) =>
    request(a)
      .post('/api/v1/auth/login')
      .set('X-Forwarded-For', ip)
      .send({ email, password: 'whatever-password' });

  it('limits login attempts per IP', async () => {
    const a = limitedApp();
    for (let i = 0; i < 3; i++) await loginFrom(a, '10.0.0.1', `x${i}@example.com`).expect(401);
    const res = await loginFrom(a, '10.0.0.1', 'x9@example.com');
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('RATE_LIMITED');
    await loginFrom(a, '10.0.0.2', 'x9@example.com').expect(401);
  });

  it('limits login attempts per email, even from different IPs', async () => {
    const a = limitedApp();
    for (let i = 0; i < 3; i++) await loginFrom(a, `10.0.1.${i}`, 'target@example.com').expect(401);
    expect((await loginFrom(a, '10.0.1.99', 'TARGET@example.com')).status).toBe(429);
  });

  it('counts the general API limit per parent, not per IP', async () => {
    const a = createApp(testConfig({ RATE_LIMIT_MAX: '3', AUTH_RATE_LIMIT_MAX: '1000' }));
    const regA = await request(a).post('/api/v1/auth/register').send(newParent());
    const regB = await request(a).post('/api/v1/auth/register').send(newParent());
    // Each registration used 1 of the shared IP budget; tokens get their own budget.
    for (let i = 0; i < 3; i++) {
      await request(a)
        .get('/api/v1/me')
        .set('Authorization', `Bearer ${regA.body.accessToken}`)
        .expect(200);
    }
    const limited = await request(a)
      .get('/api/v1/me')
      .set('Authorization', `Bearer ${regA.body.accessToken}`);
    expect(limited.status).toBe(429);
    await request(a)
      .get('/api/v1/me')
      .set('Authorization', `Bearer ${regB.body.accessToken}`)
      .expect(200);
  });
});

describe('logout does not count as token theft', () => {
  it('using a logged-out refresh token is rejected without ending other sessions', async () => {
    const { body } = await register();
    const otherDevice = await login(body.parent.email);
    await request(app)
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${body.accessToken}`)
      .send({ refreshToken: body.refreshToken })
      .expect(204);
    expect((await refresh(body.refreshToken)).status).toBe(401);
    expect((await refresh(body.refreshToken)).status).toBe(401);
    expect((await refresh(otherDevice.body.refreshToken)).status).toBe(200);
  });
});
