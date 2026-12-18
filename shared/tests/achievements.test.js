'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {
  achievementFacts,
  achievementProgress,
  achievementRewards,
  newlyUnlocked,
  retrySuccessesIn,
} = require('../achievements');

const ALL = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../../content/global/achievements.json'), 'utf8'),
);
const ids = (list) => list.map((a) => a.id);
const worlds = [
  { id: 'numeria', lessonIds: ['numeria.l01', 'numeria.l02'] },
  { id: 'letterwood', lessonIds: ['letterwood.l01'] },
];

test('a brand-new child has no badges', () => {
  assert.deepEqual(ids(newlyUnlocked(ALL, achievementFacts({ worlds }))), []);
});

test('the first lesson unlocks First Light, and 3 stars Shining Star', () => {
  const facts = achievementFacts({ bestStars: { 'numeria.l01': 3 }, worlds, daysPlayed: 1 });
  assert.deepEqual(ids(newlyUnlocked(ALL, facts)), ['ach.first-light', 'ach.shining-star']);
  const twoStars = achievementFacts({ bestStars: { 'numeria.l01': 2 }, worlds, daysPlayed: 1 });
  assert.deepEqual(ids(newlyUnlocked(ALL, twoStars)), ['ach.first-light']);
});

test('a badge unlocks exactly once', () => {
  const facts = achievementFacts({ bestStars: { 'numeria.l01': 3 }, worlds });
  const first = newlyUnlocked(ALL, facts);
  const unlocked = Object.fromEntries(first.map((a) => [a.id, { unlockedAt: 1 }]));
  assert.deepEqual(ids(newlyUnlocked(ALL, facts, unlocked)), []);
  assert.deepEqual(ids(newlyUnlocked(ALL, facts, new Set(ids(first)))), []);
});

test('counts: stars, perfect lessons, days, level, worlds, purchases, retries', () => {
  const bestStars = {};
  for (let i = 1; i <= 9; i += 1) bestStars[`numeria.l0${i}`] = 3; // 27 stars, 9 perfect
  const facts = achievementFacts({
    bestStars: { ...bestStars, 'letterwood.l01': 1 },
    worlds,
    level: 5,
    daysPlayed: 3,
    itemsPurchased: 1,
    retrySuccesses: 1,
  });
  assert.equal(facts.stars_total, 28);
  assert.equal(facts.perfect_lessons, 9);
  assert.equal(facts.worlds_played, 2);
  assert.deepEqual(ids(newlyUnlocked(ALL, facts)).sort(), [
    'ach.explorer',
    'ach.first-light',
    'ach.first-treasure',
    'ach.letterwood-hero', // its one lesson in this test world is done
    'ach.level-5',
    'ach.never-give-up',
    'ach.numeria-hero', // so are both of its lessons
    'ach.perfect-five',
    'ach.shining-star',
    'ach.star-collector',
    'ach.three-day-quester',
  ]);
});

test('a world badge needs every lesson on that world map', () => {
  const half = achievementFacts({ bestStars: { 'numeria.l01': 1 }, worlds });
  const hero = ALL.find((a) => a.id === 'ach.numeria-hero');
  assert.deepEqual(achievementProgress(hero, half, worlds), {
    progress: 1,
    target: 2,
    done: false,
  });
  const all = achievementFacts({ bestStars: { 'numeria.l01': 1, 'numeria.l02': 2 }, worlds });
  assert.equal(achievementProgress(hero, all, worlds).done, true);
});

test('progress toward a count is capped for the trophy room', () => {
  const collector = ALL.find((a) => a.id === 'ach.star-collector');
  const facts = achievementFacts({ bestStars: { 'numeria.l01': 3, 'numeria.l02': 2 } });
  assert.deepEqual(achievementProgress(collector, facts), { progress: 5, target: 25, done: false });
});

test('Never Give Up counts answers right on the third try', () => {
  assert.equal(
    retrySuccessesIn([
      { correct: true, tries: 1 },
      { correct: true, tries: 3 },
      { correct: false, tries: 3 },
      { skipped: true, correct: true, tries: 3 },
    ]),
    1,
  );
});

test('badge rewards add up', () => {
  assert.deepEqual(achievementRewards(ALL.slice(0, 2)), { xp: 0, coins: 50 });
});
