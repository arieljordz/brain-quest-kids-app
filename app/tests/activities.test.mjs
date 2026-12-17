// Pure activity rules (src/activities/logic.js). Run with `npm test` in app/.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  TYPES,
  activitySpeech,
  answer,
  feedbackFor,
  initialAttempt,
  isSupportedType,
  joinChoices,
  resultOf,
  shuffle,
  speechOf,
} from '../src/activities/logic.js';

const lesson = (id) =>
  JSON.parse(
    readFileSync(
      new URL(`../../content/packs/${id.split('.')[0]}/lessons/${id}.json`, import.meta.url),
    ),
  );
const numeria = lesson('numeria.l01');
const letterwood = lesson('letterwood.l01');
const apples = numeria.activities.find((a) => a.id === 'numeria.l01.a01');
const mc = TYPES.multiple_choice;

test('shuffle keeps every item and does not change the original', () => {
  const list = [1, 2, 3, 4];
  const out = shuffle(list);
  assert.deepEqual([...out].sort(), [1, 2, 3, 4]);
  assert.deepEqual(list, [1, 2, 3, 4]);
});

test('shuffle reaches every order over many runs', () => {
  const seen = new Set();
  for (let i = 0; i < 500; i += 1) seen.add(shuffle(['a', 'b', 'c']).join(''));
  assert.equal(seen.size, 6);
});

test('multiple choice is shuffled once and checked by choice ID', () => {
  const view = mc.prepare(apples, () => 0);
  assert.equal(view.choices.length, 3);
  assert.deepEqual(new Set(view.choices.map((c) => c.id)), new Set(['c4', 'c5', 'c6']));
  assert.equal(mc.check(apples, 'c5'), true);
  assert.equal(mc.check(apples, 'c4'), false);
  assert.equal(mc.answerTile(apples).text, '5');
});

test('every sample multiple-choice activity has its answer among the choices', () => {
  const all = [...numeria.activities, ...letterwood.activities].filter(
    (a) => a.type === 'multiple_choice',
  );
  assert.equal(all.length, 6);
  for (const a of all) assert.ok(mc.answerTile(a), a.id);
});

test('read-aloud uses speech, then text', () => {
  assert.equal(speechOf({ text: '15', speech: 'one five' }), 'one five');
  assert.equal(speechOf({ text: '15' }), '15');
  assert.equal(speechOf(undefined), '');
  assert.equal(joinChoices(['4', '5', '6']), '4, 5, or 6');
  assert.equal(joinChoices(['yes', 'no']), 'yes, or no');
});

test('read-aloud reads prompt, stimulus speech and choices in the order shown', () => {
  const view = { choices: [apples.choices[2], apples.choices[0], apples.choices[1]] };
  assert.deepEqual(activitySpeech(apples, view), [
    'How many apples are there?',
    'Count the apples.',
    '6, 4, or 5',
  ]);
});

test('read-aloud skips choices that all sound the same, so the answer is not given away', () => {
  const findB = letterwood.activities.find((a) => a.id === 'letterwood.l01.a01');
  assert.deepEqual(activitySpeech(findB, mc.prepare(findB)), ['Which one is the letter B?']);
  const fifteen = numeria.activities.find((a) => a.id === 'numeria.l01.a07');
  const spoken = activitySpeech(fifteen, { choices: fifteen.choices });
  assert.equal(spoken[1], 'one five, five zero, or five one');
  assert.ok(!spoken.join(' ').includes('fifteen, '));
});

test('right first time', () => {
  const s = answer(initialAttempt, 'c5', true);
  assert.equal(feedbackFor(s), 'correct');
  assert.deepEqual(resultOf(apples, s), {
    activityId: 'numeria.l01.a01',
    correct: true,
    tries: 1,
    hintShown: false,
    revealed: false,
  });
});

test('1st wrong: try again; 2nd wrong: hint; then right on the 3rd try', () => {
  let s = answer(initialAttempt, 'c4', false);
  assert.equal(feedbackFor(s), 'tryAgain');
  assert.equal(s.status, 'answering');
  s = answer(s, 'c6', false);
  assert.equal(feedbackFor(s), 'hint');
  assert.deepEqual(s.wrongResponses, ['c4', 'c6']);
  s = answer(s, 'c5', true);
  assert.equal(feedbackFor(s), 'correct');
  assert.deepEqual(resultOf(apples, s), {
    activityId: 'numeria.l01.a01',
    correct: true,
    tries: 3,
    hintShown: true,
    revealed: false,
  });
});

test('3rd wrong reveals the answer and ignores later answers', () => {
  let s = initialAttempt;
  for (const r of ['c4', 'c6', 'c4']) s = answer(s, r, false);
  assert.equal(feedbackFor(s), 'revealed');
  assert.equal(answer(s, 'c5', true), s);
  assert.deepEqual(resultOf(apples, s), {
    activityId: 'numeria.l01.a01',
    correct: false,
    tries: 3,
    hintShown: true,
    revealed: true,
  });
});

test('unknown types are not supported (the player shows its fallback)', () => {
  assert.equal(isSupportedType('multiple_choice'), true);
  assert.equal(isSupportedType('drag_drop'), false);
  assert.equal(isSupportedType('constructor'), false);
  assert.equal(isSupportedType(undefined), false);
});
