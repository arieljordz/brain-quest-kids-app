'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { accuracyOf, skillCounts, skillHighlights, daysBefore, inLastWeek } = require('../report');

const first = (activityId) => ({ activityId, correct: true, tries: 1 });
const later = (activityId) => ({ activityId, correct: true, tries: 2 });
const wrong = (activityId) => ({ activityId, correct: false, tries: 3, revealed: true });
const skipped = (activityId) => ({ activityId, skipped: true });

test('accuracy is right on the first try, over answered activities only', () => {
  assert.deepEqual(accuracyOf([first('a'), later('b'), wrong('c'), skipped('d')]), {
    answered: 3,
    firstTry: 1,
    accuracy: 1 / 3,
  });
  assert.equal(accuracyOf([]).accuracy, null);
});

test('skills are counted through each activity’s tags', () => {
  const tags = { a: ['math.add'], b: ['math.add', 'math.words'], gone: undefined };
  const counts = skillCounts(
    [first('a'), wrong('b'), first('gone'), skipped('a')],
    (id) => tags[id],
  );
  assert.deepEqual(Object.fromEntries(counts), {
    'math.add': { answered: 2, firstTry: 1 },
    'math.words': { answered: 1, firstTry: 0 },
  });
});

test('strongest and needs-practice skills need 5 answers, and use 80% / 70%', () => {
  const counts = new Map([
    ['s.great', { answered: 10, firstTry: 10 }],
    ['s.good', { answered: 5, firstTry: 4 }], // 80%: strong
    ['s.ok', { answered: 10, firstTry: 7 }], // 70%: neither
    ['s.weak', { answered: 6, firstTry: 3 }], // 50%
    ['s.weaker', { answered: 5, firstTry: 1 }], // 20%
    ['s.new', { answered: 4, firstTry: 0 }], // too few to judge
  ]);
  const { strongest, needsPractice } = skillHighlights(counts);
  assert.deepEqual(
    strongest.map((s) => s.tag),
    ['s.great', 's.good'],
  );
  assert.deepEqual(
    needsPractice.map((s) => s.tag),
    ['s.weaker', 's.weak'],
  );
  assert.equal(needsPractice[1].accuracy, 0.5);
});

test('each list shows at most 3 skills', () => {
  const counts = new Map(['a', 'b', 'c', 'd'].map((t) => [`s.${t}`, { answered: 5, firstTry: 5 }]));
  assert.equal(skillHighlights(counts).strongest.length, 3);
});

test('this week is today and the 6 days before', () => {
  assert.equal(daysBefore('2027-03-01', 1), '2027-02-28');
  assert.equal(daysBefore('2027-01-03', 6), '2026-12-28');
  assert.equal(inLastWeek('2027-01-05', '2027-01-05'), true);
  assert.equal(inLastWeek('2026-12-30', '2027-01-05'), true);
  assert.equal(inLastWeek('2026-12-29', '2027-01-05'), false);
  assert.equal(inLastWeek('2027-01-06', '2027-01-05'), false);
});
