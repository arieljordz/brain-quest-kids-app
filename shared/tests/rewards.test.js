'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { levelForXp, levelProgress, totalXpForLevel, xpForNextLevel } = require('../levels');
const { activityRewards, lessonRewards, levelChange } = require('../rewards');

const firstTry = { correct: true, tries: 1 };
const secondTry = { correct: true, tries: 2 };
const thirdTry = { correct: true, tries: 3 };
const revealed = { correct: false, tries: 3 };
const skipped = { skipped: true };
const times = (n, a) => Array(n).fill(a);

test('the level table matches the GDD for levels 1 to 12', () => {
  const totals = [0, 100, 250, 450, 700, 1000, 1350, 1750, 2200, 2700, 3250, 3850];
  totals.forEach((total, i) => assert.equal(totalXpForLevel(i + 1), total, `level ${i + 1}`));
  assert.equal(xpForNextLevel(1), 100);
  assert.equal(xpForNextLevel(10), 550); // level 10 → 11
});

test('the level for an XP total', () => {
  assert.equal(levelForXp(0), 1);
  assert.equal(levelForXp(99), 1);
  assert.equal(levelForXp(100), 2);
  assert.equal(levelForXp(249), 2);
  assert.equal(levelForXp(250), 3);
  assert.equal(levelForXp(2700), 10);
  assert.equal(levelForXp(3849), 11);
  assert.equal(levelForXp(-5), 1);
});

test('the XP bar inside a level', () => {
  assert.deepEqual(levelProgress(175), {
    level: 2,
    xpIntoLevel: 75,
    xpForNextLevel: 150,
    fraction: 0.5,
  });
  assert.equal(levelProgress(0).fraction, 0);
});

test('each activity gives what the rewards table says', () => {
  assert.deepEqual(activityRewards(firstTry), { xp: 10, coins: 1 });
  assert.deepEqual(activityRewards(secondTry), { xp: 5, coins: 0 });
  assert.deepEqual(activityRewards(thirdTry), { xp: 5, coins: 0 });
  assert.deepEqual(activityRewards(revealed), { xp: 2, coins: 0 });
  assert.deepEqual(activityRewards(skipped), { xp: 0, coins: 0 });
});

test('GDD example: a perfect first run of a 10-activity lesson is 120 XP and 35 coins', () => {
  const r = lessonRewards(times(10, firstTry), { bestStars: 0, completions: 0 });
  assert.equal(r.stars, 3);
  assert.equal(r.newStars, 3);
  assert.equal(r.xp, 120);
  assert.equal(r.coins, 35);
  assert.equal(r.firstTime, true);
});

test('GDD average run: 8 of 10 first try, 2 stars is 110 XP and 28 coins', () => {
  const r = lessonRewards([...times(8, firstTry), secondTry, thirdTry]);
  assert.equal(r.stars, 2);
  assert.equal(r.xp, 110);
  assert.equal(r.coins, 28);
});

test('replaying for the same stars gives no star coins and the replay bonus', () => {
  const r = lessonRewards(times(10, firstTry), { bestStars: 3, completions: 1 });
  assert.equal(r.firstTime, false);
  assert.equal(r.newStars, 0);
  assert.equal(r.xp, 100 + 10);
  assert.equal(r.coins, 10 + 2);
  assert.equal(r.bestStars, 3);
});

test('replaying can raise the best stars and pays only for the new ones', () => {
  const r = lessonRewards(times(10, firstTry), { bestStars: 1, completions: 2 });
  assert.equal(r.newStars, 2);
  assert.equal(r.coins, 10 + 2 + 2 * 5);
  assert.equal(r.bestStars, 3);
});

test('a worse replay never lowers the best stars', () => {
  const r = lessonRewards(times(10, revealed), { bestStars: 3, completions: 1 });
  assert.equal(r.stars, 1);
  assert.equal(r.bestStars, 3);
  assert.equal(r.newStars, 0);
  assert.equal(r.xp, 10 * 2 + 10);
  assert.equal(r.coins, 2);
});

test('a first run where every answer was shown still gives the completion reward and a star', () => {
  const r = lessonRewards(times(8, revealed));
  assert.equal(r.stars, 1);
  assert.equal(r.xp, 8 * 2 + 20);
  assert.equal(r.coins, 10 + 5);
});

test('level changes', () => {
  assert.deepEqual(levelChange(80, 40), { from: 1, to: 2 });
  assert.deepEqual(levelChange(0, 260), { from: 1, to: 3 });
  assert.equal(levelChange(100, 40), null);
});
