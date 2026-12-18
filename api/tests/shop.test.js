'use strict';
const request = require('supertest');
const { createApp } = require('../src/app');
const Parent = require('../src/models/Parent');
const RefreshToken = require('../src/models/RefreshToken');
const ChildProfile = require('../src/models/ChildProfile');
const PlayerStats = require('../src/models/PlayerStats');
const Inventory = require('../src/models/Inventory');
const { CURRENT_CONSENT_VERSION } = require('../src/config/constants');
const { totalXpForLevel } = require('../../shared/levels');
const { startTestDb, stopTestDb } = require('./helpers/testDb');
const { testConfig } = require('./helpers/testConfig');

const app = createApp(testConfig({ AUTH_RATE_LIMIT_MAX: '1000', RATE_LIMIT_MAX: '10000' }));

const CAP = 'item.hat.cap-red'; // 30 coins, level 1
const SUN_HAT = 'item.hat.sun-hat'; // 35 coins, level 1
const CROWN = 'item.hat.royal-crown'; // 140 coins, level 10
const COAT = 'item.outfit.coat-blue'; // 40 coins, level 1
const SPECTACLES = 'item.accessory.hoots-spectacles'; // quest reward only

let n = 0;
async function newParentWithChild({ coins = 0, level = 1 } = {}) {
  const res = await request(app)
    .post('/api/v1/auth/register')
    .send({
      name: 'Parent',
      email: `shop${++n}@example.com`,
      password: 'lantern-crystal-42',
      isAdultConfirmed: true,
      consentVersion: CURRENT_CONSENT_VERSION,
    })
    .expect(201);
  const token = res.body.accessToken;
  const as = (method, path) =>
    request(app)[method](`/api/v1${path}`).set('Authorization', `Bearer ${token}`);
  const child = await as('post', '/children')
    .send({ displayName: 'Mia', avatarId: 'avatar.fox', grade: 1 })
    .expect(201);
  const childId = child.body.child.id;
  // Coins and XP as if earned from lessons.
  await PlayerStats.updateOne({ childId }, { coins, xp: totalXpForLevel(level), level });
  return {
    childId,
    as,
    buy: (itemId, id = childId) => as('post', `/children/${id}/purchases`).send({ itemId }),
    wear: (equipped, id = childId) => as('put', `/children/${id}/equipped`).send(equipped),
    progress: () => as('get', `/children/${childId}/progress`),
  };
}

const wearing = (slots) => ({ hat: null, outfit: null, accessory: null, pet: null, ...slots });

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(async () => {
  await Promise.all(
    [Parent, RefreshToken, ChildProfile, PlayerStats, Inventory].map((m) => m.deleteMany({})),
  );
});

describe('POST /children/:id/purchases', () => {
  it('takes the coins and adds the item', async () => {
    const p = await newParentWithChild({ coins: 50 });
    const res = await p.buy(CAP).expect(201);
    // 50 - 30, then 25 for the First Treasure badge.
    expect(res.body.achievementsUnlocked).toEqual(['ach.first-treasure']);
    expect(res.body.progress.stats.coins).toBe(20 + 25);
    expect(res.body.progress.inventory.owned).toEqual([CAP]);

    // Saved, so it comes back after a reinstall.
    const restored = await p.progress().expect(200);
    expect(restored.body.inventory.owned).toEqual([CAP]);
    expect(restored.body.stats.coins).toBe(45);
    expect(restored.body.achievements.map((a) => a.achievementId)).toEqual(['ach.first-treasure']);

    // The second purchase doesn't unlock First Treasure again.
    const again = await p.buy(SUN_HAT).expect(201);
    expect(again.body.achievementsUnlocked).toEqual([]);
    expect(again.body.progress.stats.coins).toBe(45 - 35);
    const inv = await Inventory.findOne({ childId: p.childId });
    expect(inv.owned[0]).toMatchObject({ itemId: CAP, source: 'shop' });
  });

  it("can't buy without enough coins", async () => {
    const p = await newParentWithChild({ coins: 29 });
    const res = await p.buy(CAP).expect(409);
    expect(res.body.error.code).toBe('INSUFFICIENT_COINS');
    const after = await p.progress();
    expect(after.body.stats.coins).toBe(29);
    expect(after.body.inventory.owned).toEqual([]);
  });

  it("can't buy an item above the child's level", async () => {
    const p = await newParentWithChild({ coins: 500, level: 9 });
    const res = await p.buy(CROWN).expect(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
    expect(res.body.error.details[0].field).toBe('itemId');

    const ten = await newParentWithChild({ coins: 500, level: 10 });
    await ten.buy(CROWN).expect(201);
  });

  it("can't buy the same item twice, even twice at the same moment", async () => {
    const p = await newParentWithChild({ coins: 100 });
    const both = await Promise.all([p.buy(CAP), p.buy(CAP)]);
    expect(both.map((r) => r.status).sort()).toEqual([201, 409]);
    const after = await p.progress();
    expect(after.body.stats.coins).toBe(70 + 25);
    expect(after.body.inventory.owned).toEqual([CAP]);
    expect((await p.buy(CAP).expect(409)).body.error.code).toBe('CONFLICT');
  });

  it("two different items at once can't spend more coins than the child has", async () => {
    // 40 coins buys one of them; even with First Treasure's 25 coins, not the other as well.
    const p = await newParentWithChild({ coins: 40 });
    const both = await Promise.all([p.buy('item.outfit.coat-blue'), p.buy(SUN_HAT)]);
    expect(both.map((r) => r.status).sort()).toEqual([201, 409]);
    const after = await p.progress();
    expect(after.body.inventory.owned).toHaveLength(1);
    expect(after.body.stats.coins).toBeGreaterThanOrEqual(0);
  });

  it('quest rewards and unknown items are not for sale', async () => {
    const p = await newParentWithChild({ coins: 999, level: 20 });
    for (const itemId of [SPECTACLES, 'item.hat.no-such-hat']) {
      const res = await p.buy(itemId).expect(400);
      expect(res.body.error.details[0].field).toBe('itemId');
    }
    await p.buy('not an item').expect(400);
    await p
      .as('post', `/children/${p.childId}/purchases`)
      .send({ itemId: CAP, price: 0 })
      .expect(400);
  });

  it("can't buy for another parent's child, or without logging in", async () => {
    const mine = await newParentWithChild({ coins: 100 });
    const other = await newParentWithChild({ coins: 100 });
    await mine.buy(CAP, other.childId).expect(404);
    await request(app)
      .post(`/api/v1/children/${mine.childId}/purchases`)
      .send({ itemId: CAP })
      .expect(401);
  });
});

describe('PUT /children/:id/equipped', () => {
  it('wears owned items in their slots, and takes them off', async () => {
    const p = await newParentWithChild({ coins: 100 });
    await p.buy(CAP).expect(201);
    await p.buy(COAT).expect(201);
    const on = await p.wear(wearing({ hat: CAP, outfit: COAT })).expect(200);
    expect(on.body.progress.inventory.equipped).toEqual(wearing({ hat: CAP, outfit: COAT }));
    expect((await p.progress()).body.inventory.equipped.hat).toBe(CAP);

    const off = await p.wear(wearing({ outfit: COAT })).expect(200);
    expect(off.body.progress.inventory.equipped).toEqual(wearing({ outfit: COAT }));
  });

  it('can wear a quest reward', async () => {
    const p = await newParentWithChild();
    await Inventory.updateOne(
      { childId: p.childId },
      { $push: { owned: { itemId: SPECTACLES, acquiredAt: new Date(), source: 'quest' } } },
    );
    await p.wear(wearing({ accessory: SPECTACLES })).expect(200);
  });

  it("won't wear items the child doesn't own, or in the wrong slot", async () => {
    const p = await newParentWithChild({ coins: 100 });
    await p.buy(CAP).expect(201);
    const notOwned = await p.wear(wearing({ outfit: COAT })).expect(400);
    expect(notOwned.body.error.details[0].field).toBe('outfit');
    const wrongSlot = await p.wear(wearing({ pet: CAP })).expect(400);
    expect(wrongSlot.body.error.details[0].field).toBe('pet');
    // Every slot must be sent, and nothing else.
    await p.wear({ hat: CAP }).expect(400);
    await p.wear({ ...wearing({ hat: CAP }), cape: null }).expect(400);
    expect((await p.progress()).body.inventory.equipped).toEqual(wearing({}));
  });

  it("can't dress another parent's child", async () => {
    const mine = await newParentWithChild();
    const other = await newParentWithChild();
    await mine.wear(wearing({}), other.childId).expect(404);
  });
});
