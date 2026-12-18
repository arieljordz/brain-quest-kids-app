'use strict';
const request = require('supertest');
const { createApp } = require('../src/app');
const Parent = require('../src/models/Parent');
const RefreshToken = require('../src/models/RefreshToken');
const { CURRENT_CONSENT_VERSION } = require('../src/config/constants');
const { startTestDb, stopTestDb } = require('./helpers/testDb');
const { testConfig } = require('./helpers/testConfig');

const app = createApp(testConfig({ AUTH_RATE_LIMIT_MAX: '1000', RATE_LIMIT_MAX: '10000' }));
const PASSWORD = 'lantern-crystal-42';
const NEW_PASSWORD = 'crystal-river-77';

let n = 0;
async function newParent() {
  const email = `account${++n}@example.com`;
  const res = await request(app)
    .post('/api/v1/auth/register')
    .send({
      name: 'Sam',
      email,
      password: PASSWORD,
      isAdultConfirmed: true,
      consentVersion: CURRENT_CONSENT_VERSION,
    })
    .expect(201);
  const as = (method, path, token = res.body.accessToken) =>
    request(app)[method](`/api/v1${path}`).set('Authorization', `Bearer ${token}`);
  return { email, as, accessToken: res.body.accessToken, refreshToken: res.body.refreshToken };
}
const login = (email, password) =>
  request(app).post('/api/v1/auth/login').send({ email, password });
const refresh = (refreshToken) => request(app).post('/api/v1/auth/refresh').send({ refreshToken });

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(async () => {
  await Promise.all([Parent.deleteMany({}), RefreshToken.deleteMany({})]);
});

describe('PATCH /me', () => {
  it('changes the name', async () => {
    const p = await newParent();
    const res = await p.as('patch', '/me').send({ name: '  Alex  ' }).expect(200);
    expect(res.body.parent.name).toBe('Alex');
    expect((await p.as('get', '/me').expect(200)).body.parent.name).toBe('Alex');
  });

  it('needs a name, and the email can’t be changed here', async () => {
    const p = await newParent();
    expect((await p.as('patch', '/me').send({ name: ' ' })).status).toBe(400);
    const res = await p.as('patch', '/me').send({ name: 'Alex', email: 'new@example.com' });
    expect(res.status).toBe(400);
    expect(res.body.error.details).toContainEqual({ field: 'email', issue: 'unknown field' });
  });

  it('needs a login', async () => {
    await request(app).patch('/api/v1/me').send({ name: 'Alex' }).expect(401);
  });
});

describe('POST /me/password', () => {
  it('changes the password, logs out other devices and keeps this one in', async () => {
    const p = await newParent();
    const otherPhone = (await login(p.email, PASSWORD).expect(200)).body;

    const res = await p
      .as('post', '/me/password')
      .send({ currentPassword: PASSWORD, newPassword: NEW_PASSWORD })
      .expect(200);
    expect(res.body.parent.email).toBe(p.email);

    // Every old session is over; this device's new tokens work.
    await refresh(otherPhone.refreshToken).expect(401);
    await refresh(p.refreshToken).expect(401);
    await refresh(res.body.refreshToken).expect(200);
    await p.as('get', '/me', res.body.accessToken).expect(200);

    // Only the new password logs in.
    await login(p.email, PASSWORD).expect(401);
    await login(p.email, NEW_PASSWORD).expect(200);
  });

  it('needs the right current password', async () => {
    const p = await newParent();
    const res = await p
      .as('post', '/me/password')
      .send({ currentPassword: 'not-my-password', newPassword: NEW_PASSWORD })
      .expect(400);
    expect(res.body.error.details).toEqual([{ field: 'currentPassword', issue: 'does not match' }]);
    await login(p.email, PASSWORD).expect(200);
  });

  it('the new password follows the sign-up rules and must be new', async () => {
    const p = await newParent();
    const send = (newPassword) =>
      p.as('post', '/me/password').send({ currentPassword: PASSWORD, newPassword });
    expect((await send('short')).body.error.details[0].field).toBe('newPassword');
    expect((await send('password123')).body.error.details[0].field).toBe('newPassword');
    const same = await send(PASSWORD);
    expect(same.status).toBe(400);
    expect(same.body.error.details).toEqual([
      { field: 'newPassword', issue: 'same as the current password' },
    ]);
  });

  it('needs a login', async () => {
    await request(app)
      .post('/api/v1/me/password')
      .send({ currentPassword: PASSWORD, newPassword: NEW_PASSWORD })
      .expect(401);
  });
});
