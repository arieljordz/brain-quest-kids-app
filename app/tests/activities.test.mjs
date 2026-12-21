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
  CORRECT,
  PROGRESS,
  WRONG,
  isLoneSymbol,
  isSupported,
  isSupportedType,
  isTypedAnswerRight,
  joinChoices,
  resultOf,
  revealSpeech,
  shuffle,
  shuffleAway,
  speechOf,
  stimulusVariant,
} from '../src/activities/logic.js';

const lesson = (id) =>
  JSON.parse(
    readFileSync(
      new URL(`../../content/sample/packs/${id.split('.')[0]}/lessons/${id}.json`, import.meta.url),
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
  assert.equal(mc.evaluate(apples, 'c5'), CORRECT);
  assert.equal(mc.evaluate(apples, 'c4'), WRONG);
  assert.equal(mc.answerTile(apples).text, '5');
});

test('every sample multiple-choice activity has its answer among the choices', () => {
  const all = [...numeria.activities, ...letterwood.activities].filter(
    (a) => a.type === 'multiple_choice',
  );
  assert.equal(all.length, 7);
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
  const s = answer(initialAttempt, 'c5', CORRECT);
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
  let s = answer(initialAttempt, 'c4', WRONG);
  assert.equal(feedbackFor(s), 'tryAgain');
  assert.equal(s.status, 'answering');
  s = answer(s, 'c6', WRONG);
  assert.equal(feedbackFor(s), 'hint');
  assert.deepEqual(s.wrongResponses, ['c4', 'c6']);
  s = answer(s, 'c5', CORRECT);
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
  for (const r of ['c4', 'c6', 'c4']) s = answer(s, r, WRONG);
  assert.equal(feedbackFor(s), 'revealed');
  assert.equal(answer(s, 'c5', CORRECT), s);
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
  assert.equal(isSupportedType('drag_drop'), true);
  assert.equal(isSupportedType('constructor'), false);
  assert.equal(isSupportedType(undefined), false);
});

// ── Phase 2.2 types ───────────────────────────────────────────────────────────────────────

const byId = (id) => [...numeria.activities, ...letterwood.activities].find((a) => a.id === id);

test('every sample activity is playable', () => {
  for (const a of [...numeria.activities, ...letterwood.activities])
    assert.ok(isSupported(a), a.id);
  assert.equal(isSupported({ type: 'drag_drop', mode: 'juggle' }), false);
  assert.equal(isSupported({ type: 'drag_drop', mode: 'constructor' }), false);
  assert.equal(isSupported(null), false);
});

test('typing ignores case and spaces around the answer', () => {
  const afterA = byId('letterwood.l01.a06'); // answer "B"
  assert.equal(isTypedAnswerRight(afterA, 'B'), true);
  assert.equal(isTypedAnswerRight(afterA, ' b '), true);
  assert.equal(isTypedAnswerRight(afterA, 'C'), false);
  assert.equal(isTypedAnswerRight(afterA, '   '), false);
  const ducks = byId('numeria.l01.a06'); // answer "12"
  assert.equal(TYPES.typing.evaluate(ducks, '12'), CORRECT);
  assert.equal(TYPES.typing.evaluate(ducks, '21'), WRONG);
  assert.deepEqual(TYPES.typing.answerTile(ducks), { text: '12' });
});

test('typing accepts listed variants and respects caseSensitive', () => {
  const colour = { answer: 'color', accept: ['colour'] };
  assert.equal(isTypedAnswerRight(colour, 'Colour'), true);
  assert.equal(isTypedAnswerRight(colour, 'colr'), false);
  const cat = { answer: 'Cat', caseSensitive: true };
  assert.equal(isTypedAnswerRight(cat, 'Cat '), true);
  assert.equal(isTypedAnswerRight(cat, 'cat'), false);
  assert.equal(isTypedAnswerRight({ answer: 'ice cream' }, ' ice   cream '), true);
});

test('matching: wrong pair, right pairs, and the last pair finishes it', () => {
  const fish = byId('numeria.l01.a05');
  const m = TYPES.matching;
  assert.equal(m.evaluate(fish, { leftId: 'p2', rightId: 'p4', matched: 0 }), WRONG);
  assert.equal(m.evaluate(fish, { leftId: 'p2', rightId: 'p2', matched: 0 }), PROGRESS);
  assert.equal(m.evaluate(fish, { leftId: 'p6', rightId: 'p6', matched: 2 }), CORRECT);
  const rights = m.prepare(fish).rights.map((p) => p.id);
  assert.deepEqual([...rights].sort(), ['p2', 'p4', 'p6']);
  assert.notDeepEqual(rights, ['p2', 'p4', 'p6']); // never lined up already
});

test('drag sort: right basket is progress until the last item', () => {
  const letters = byId('letterwood.l01.a04');
  const d = TYPES.drag_drop;
  assert.equal(d.evaluate(letters, { itemId: 'big-a', targetId: 'lower', placed: 0 }), WRONG);
  assert.equal(d.evaluate(letters, { itemId: 'big-a', targetId: 'upper', placed: 0 }), PROGRESS);
  assert.equal(d.evaluate(letters, { itemId: 'small-s', targetId: 'lower', placed: 5 }), CORRECT);
  assert.equal(d.prepare(letters).items.length, 6);
});

test('drag order: only the content order is right, and it never starts solved', () => {
  const nums = byId('numeria.l01.a04');
  const d = TYPES.drag_drop;
  assert.equal(d.evaluate(nums, ['n1', 'n2', 'n3', 'n4']), CORRECT);
  assert.equal(d.evaluate(nums, ['n2', 'n1', 'n3', 'n4']), WRONG);
  for (let i = 0; i < 50; i += 1) {
    assert.notDeepEqual(
      d.prepare(nums).items.map((x) => x.id),
      ['n1', 'n2', 'n3', 'n4'],
    );
  }
  assert.deepEqual(
    shuffleAway([1], () => 0),
    [1],
  );
});

test('drag count: the number in the basket must match', () => {
  const stars = byId('numeria.l01.a02');
  assert.equal(TYPES.drag_drop.evaluate(stars, 7), CORRECT);
  assert.equal(TYPES.drag_drop.evaluate(stars, 6), WRONG);
  assert.deepEqual(TYPES.drag_drop.answerTile(stars), { text: '7' });
});

test('progress steps never count as tries', () => {
  let s = answer(initialAttempt, { leftId: 'a', rightId: 'a' }, PROGRESS);
  assert.equal(s, initialAttempt);
  s = answer(s, { leftId: 'a', rightId: 'm' }, WRONG);
  s = answer(s, { leftId: 'm', rightId: 'm' }, PROGRESS);
  s = answer(s, { leftId: 't', rightId: 't' }, CORRECT);
  assert.equal(s.status, 'correct');
  assert.equal(s.wrongTries, 1);
});

test('a lone clock or shape is drawn big, but rows, numbers and words are not', () => {
  for (const t of ['🕝', '🔺', '🟦', '▬', '⭐']) assert.equal(isLoneSymbol(t), true, t);
  for (const t of ['🍎 🍎', '12', '25¢', 'Square', '<', '', undefined])
    assert.equal(isLoneSymbol(t), false, String(t));
});

test('the reveal message says the answer, not the placeholder that hid it', () => {
  const cat = lesson('letterwood.l03').activities.find((a) => a.id === 'letterwood.l03.a01');
  const right = cat.choices.find((c) => c.id === cat.answer);
  assert.equal(right.speech, 'this word');
  assert.equal(revealSpeech(cat, right), 'cat');
  // Choices with their own words keep them.
  const before = lesson('letterwood.l01').activities.find((a) => a.id === 'letterwood.l01.a10');
  const g = before.choices.find((c) => c.id === before.answer);
  assert.equal(revealSpeech(before, g), 'the letter G');
  assert.equal(revealSpeech(cat, null), '');
});

test('Letterwood: reading choices never read the answer aloud', () => {
  const world = JSON.parse(
    readFileSync(
      new URL('../../content/sample/packs/letterwood/world.json', import.meta.url),
      'utf8',
    ),
  );
  for (const { id } of world.lessons) {
    for (const a of lesson(id).activities) {
      if (a.type !== 'multiple_choice' || !/^Find the word /.test(a.prompt.speech ?? '')) continue;
      assert.deepEqual(
        activitySpeech(a, TYPES[a.type].prepare(a, Math.random)),
        [a.prompt.speech],
        a.id,
      );
    }
  }
});

test('a story is drawn at reading size, a picture or a word stays big', () => {
  assert.equal(stimulusVariant({ text: '🐱' }), 'display');
  assert.equal(stimulusVariant({ text: 'c a t' }), 'display');
  const story = lesson('letterwood.l09').activities[0].stimulus;
  assert.equal(stimulusVariant(story), 'heading');
  assert.equal(stimulusVariant(undefined), 'display');
});
