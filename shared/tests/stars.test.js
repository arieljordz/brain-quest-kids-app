'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { isFirstTry, lessonScore, lessonStars, starsFor } = require('../stars');

const right = (tries = 1) => ({ correct: true, tries });
const revealed = { correct: false, tries: 3 };
const skipped = { skipped: true };

test('stars follow the GDD thresholds: 90%+ is 3, 70–89% is 2, anything else is 1', () => {
  assert.equal(starsFor(10, 10), 3);
  assert.equal(starsFor(9, 10), 3); // exactly 90%
  assert.equal(starsFor(8, 10), 2);
  assert.equal(starsFor(7, 10), 2); // exactly 70%
  assert.equal(starsFor(6, 10), 1);
  assert.equal(starsFor(0, 10), 1); // finishing always earns a star
});

test('8-activity lessons: 8/8 is 3 stars, 7/8 (87.5%) is 2, 5/8 (62.5%) is 1', () => {
  assert.equal(starsFor(8, 8), 3);
  assert.equal(starsFor(7, 8), 2);
  assert.equal(starsFor(6, 8), 2); // 75%
  assert.equal(starsFor(5, 8), 1);
});

test('a lesson with nothing to count still earns one star', () => {
  assert.equal(starsFor(0, 0), 1);
  assert.equal(lessonStars([]), 1);
  assert.equal(lessonStars([skipped]), 1);
});

test('only right answers on the first try count', () => {
  assert.equal(isFirstTry(right(1)), true);
  assert.equal(isFirstTry(right(2)), false); // right on the second try
  assert.equal(isFirstTry(revealed), false);
  assert.equal(isFirstTry(skipped), false);
});

test('lessonScore counts first tries and right answers, leaving out skipped activities', () => {
  const attempts = [right(), right(), right(2), revealed, skipped];
  assert.deepEqual(lessonScore(attempts), {
    total: 4,
    firstTry: 2,
    correct: 3,
  });
  assert.equal(lessonStars(attempts), 1); // 2 of 4 = 50%
});

test('a perfect lesson with one skipped activity is still 3 stars', () => {
  const attempts = [...Array(7).fill(right()), skipped];
  assert.equal(lessonStars(attempts), 3);
});
