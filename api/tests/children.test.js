'use strict';
const mongoose = require('mongoose');
const request = require('supertest');
const { createApp } = require('../src/app');
const Parent = require('../src/models/Parent');
const RefreshToken = require('../src/models/RefreshToken');
const ChildProfile = require('../src/models/ChildProfile');
const PlayerStats = require('../src/models/PlayerStats');
const Inventory = require('../src/models/Inventory');
const { CURRENT_CONSENT_VERSION } = require('../src/config/constants');
const { startTestDb, stopTestDb } = require('./helpers/testDb');
const { testConfig } = require('./helpers/testConfig');

const app = createApp(testConfig({ AUTH_RATE_LIMIT_MAX: '1000' }));

let n = 0;
async function newParent() {
  const res = await request(app)
    .post('/api/v1/auth/register')
    .send({
      name: 'Parent',
      email: `parent${++n}@example.com`,
      password: 'lantern-crystal-42',
      isAdultConfirmed: true,
      consentVersion: CURRENT_CONSENT_VERSION,
    })
    .expect(201);
  const token = res.body.accessToken;
  const as = (method, path) =>
    request(app)[method](`/api/v1${path}`).set('Authorization', `Bearer ${token}`);
  return {
    id: res.body.parent.id,
    list: () => as('get', '/children'),
    create: (body) => as('post', '/children').send(body),
    update: (id, body) => as('patch', `/children/${id}`).send(body),
    remove: (id) => as('delete', `/children/${id}`),
  };
}

const MIA = { displayName: 'Mia', avatarId: 'avatar.fox', grade: 1 };
const LEO = { displayName: 'Leo', avatarId: 'avatar.kid-2', grade: 2 };

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(async () => {
  await Promise.all(
    [Parent, RefreshToken, ChildProfile, PlayerStats, Inventory].map((m) => m.deleteMany({})),
  );
});

describe('POST /children', () => {
  it('creates a child with fresh stats and an empty inventory', async () => {
    const p = await newParent();
    const res = await p.create(MIA);
    expect(res.status).toBe(201);
    expect(res.body.child).toEqual({
      id: expect.any(String),
      displayName: 'Mia',
      avatarId: 'avatar.fox',
      grade: 1,
      createdAt: expect.any(String),
      stats: { level: 1, xp: 0, coins: 0, totalStars: 0 },
    });

    const inv = await Inventory.findOne({ childId: res.body.child.id }).lean();
    expect(inv.owned).toEqual([]);
    expect(inv.equipped).toEqual({ hat: null, outfit: null, accessory: null, pet: null });
  });

  it('trims the name and accepts letters from any language', async () => {
    const p = await newParent();
    const res = await p.create({ ...MIA, displayName: '  Zoë-Anne ' });
    expect(res.status).toBe(201);
    expect(res.body.child.displayName).toBe('Zoë-Anne');
    expect((await p.create({ ...MIA, displayName: 'José' })).status).toBe(201);
  });

  it.each([
    ['an empty name', { displayName: '  ' }, 'displayName'],
    ['a name over 20 characters', { displayName: 'A'.repeat(21) }, 'displayName'],
    ['an email as a name', { displayName: 'mia@example.com' }, 'displayName'],
    ['a phone number as a name', { displayName: '555 1234' }, 'displayName'],
    ['an unknown avatar', { avatarId: 'avatar.dragon' }, 'avatarId'],
    ['grade 0', { grade: 0 }, 'grade'],
    ['grade 7', { grade: 7 }, 'grade'],
    ['a grade as text', { grade: '2' }, 'grade'],
    ['an unknown field', { birthday: '2019-01-01' }, 'birthday'],
  ])('rejects %s', async (_label, overrides, field) => {
    const p = await newParent();
    const res = await p.create({ ...MIA, ...overrides });
    expect(res.status).toBe(400);
    expect(res.body.error.details.map((d) => d.field)).toContain(field);
  });

  it('allows at most 5 children per parent', async () => {
    const p = await newParent();
    for (let i = 0; i < 5; i++) {
      await p.create({ ...MIA, displayName: `Kid ${'abcde'[i]}` }).expect(201);
    }
    const res = await p.create(LEO);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('LIMIT_REACHED');
    expect(await ChildProfile.countDocuments({})).toBe(5);
  });

  it('needs a logged-in parent', async () => {
    const res = await request(app).post('/api/v1/children').send(MIA);
    expect(res.status).toBe(401);
  });
});

describe('GET /children', () => {
  it('lists only my children, oldest first, with stats', async () => {
    const me = await newParent();
    const other = await newParent();
    await me.create(MIA).expect(201);
    await me.create(LEO).expect(201);
    await other.create({ ...MIA, displayName: 'Ava' }).expect(201);

    const res = await me.list();
    expect(res.status).toBe(200);
    expect(res.body.children.map((c) => c.displayName)).toEqual(['Mia', 'Leo']);
    expect(res.body.children[0].stats).toEqual({ level: 1, xp: 0, coins: 0, totalStars: 0 });
  });

  it('returns an empty list for a new parent', async () => {
    const p = await newParent();
    expect((await p.list()).body).toEqual({ children: [] });
  });
});

describe('PATCH /children/:id', () => {
  it('changes only the given fields', async () => {
    const p = await newParent();
    const { child } = (await p.create(MIA)).body;
    const res = await p.update(child.id, { grade: 2, avatarId: 'avatar.cat' });
    expect(res.status).toBe(200);
    expect(res.body.child).toMatchObject({ displayName: 'Mia', grade: 2, avatarId: 'avatar.cat' });
  });

  it('rejects an empty change and invalid values', async () => {
    const p = await newParent();
    const { child } = (await p.create(MIA)).body;
    expect((await p.update(child.id, {})).status).toBe(400);
    expect((await p.update(child.id, { grade: 9 })).status).toBe(400);
    expect((await p.update(child.id, { parentId: new mongoose.Types.ObjectId() })).status).toBe(
      400,
    );
  });
});

describe('DELETE /children/:id', () => {
  it('deletes the child and all their data', async () => {
    const p = await newParent();
    const { child } = (await p.create(MIA)).body;
    expect((await p.remove(child.id)).status).toBe(204);
    expect(await ChildProfile.countDocuments({ _id: child.id })).toBe(0);
    expect(await PlayerStats.countDocuments({ childId: child.id })).toBe(0);
    expect(await Inventory.countDocuments({ childId: child.id })).toBe(0);
    expect((await p.remove(child.id)).status).toBe(404);
  });

  it('frees a slot under the 5-child limit', async () => {
    const p = await newParent();
    const ids = [];
    for (let i = 0; i < 5; i++) {
      ids.push((await p.create({ ...MIA, displayName: `Kid ${'abcde'[i]}` })).body.child.id);
    }
    await p.remove(ids[0]).expect(204);
    expect((await p.create(LEO)).status).toBe(201);
  });
});

describe("another parent's children", () => {
  it('cannot be changed or deleted, and look exactly like missing children (404)', async () => {
    const owner = await newParent();
    const intruder = await newParent();
    const { child } = (await owner.create(MIA)).body;
    const missingId = new mongoose.Types.ObjectId().toString();

    const editTheirs = await intruder.update(child.id, { displayName: 'Hacked' });
    const editMissing = await intruder.update(missingId, { displayName: 'Hacked' });
    expect(editTheirs.status).toBe(404);
    expect(editTheirs.body).toEqual(editMissing.body);

    const deleteTheirs = await intruder.remove(child.id);
    expect(deleteTheirs.status).toBe(404);
    expect(deleteTheirs.body).toEqual((await intruder.remove(missingId)).body);

    expect((await intruder.list()).body.children).toEqual([]);
    const stillThere = await ChildProfile.findById(child.id).lean();
    expect(stillThere.displayName).toBe('Mia');
    expect(await PlayerStats.countDocuments({ childId: child.id })).toBe(1);
  });

  it('treats malformed IDs as not found', async () => {
    const p = await newParent();
    expect((await p.update('not-an-id', { grade: 2 })).status).toBe(404);
    expect((await p.remove('../../parents')).status).toBe(404);
  });
});
