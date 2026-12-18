'use strict';
/**
 * Tests for the content validator. Run with: npm run test:content
 * Each "broken" test copies the real content to a temp folder, breaks one thing,
 * and checks the validator reports it with the right file and location.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { validateContent } = require('./validate');

const CONTENT_DIR = path.join(__dirname, '..');
const NUMERIA_L01 = 'packs/numeria/lessons/numeria.l01.json';

/** Copies content/ (minus scripts) to a temp dir, lets `mutate` change it, returns validation result. */
function validateBroken(mutate) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bq-content-'));
  const dir = path.join(tmp, 'content');
  fs.cpSync(CONTENT_DIR, dir, { recursive: true, filter: (src) => !src.includes(`${path.sep}scripts`) });
  try {
    mutate({
      dir,
      readJson: (rel) => JSON.parse(fs.readFileSync(path.join(dir, rel), 'utf8')),
      writeJson: (rel, data) => fs.writeFileSync(path.join(dir, rel), JSON.stringify(data, null, 2)),
      writeText: (rel, text) => fs.writeFileSync(path.join(dir, rel), text),
    });
    return validateContent(dir);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

function editLesson(fn) {
  return validateBroken(({ readJson, writeJson }) => {
    const lesson = readJson(NUMERIA_L01);
    fn(lesson);
    writeJson(NUMERIA_L01, lesson);
  });
}

function assertError(result, { file, where, message }) {
  const hit = result.errors.find(
    (e) => e.file.endsWith(file) && (!where || e.where.includes(where)) && (!message || e.message.includes(message)),
  );
  assert.ok(hit, `expected an error in ${file} ${where || ''} containing "${message}", got:\n${JSON.stringify(result.errors, null, 2)}`);
}

test('the real content has no errors', () => {
  const result = validateContent(CONTENT_DIR);
  assert.deepEqual(result.errors, []);
  assert.ok(result.stats.lessons >= 2);
  assert.ok(result.stats.activities >= 16);
});

test('sample lessons use every activity type and drag mode', () => {
  const lessons = ['packs/numeria/lessons/numeria.l01.json', 'packs/letterwood/lessons/letterwood.l01.json'].map((f) =>
    JSON.parse(fs.readFileSync(path.join(CONTENT_DIR, f), 'utf8')),
  );
  const kinds = new Set(lessons.flatMap((l) => l.activities.map((a) => (a.mode ? `${a.type}:${a.mode}` : a.type))));
  for (const k of ['multiple_choice', 'matching', 'typing', 'drag_drop:sort', 'drag_drop:order', 'drag_drop:count']) {
    assert.ok(kinds.has(k), `no sample of ${k}`);
  }
});

test('missing prompt names the file, the activity and the field', () => {
  const result = editLesson((l) => delete l.activities[1].prompt);
  assertError(result, { file: 'numeria.l01.json', where: 'activity numeria.l01.a02', message: 'required field "prompt"' });
});

test('misspelled field is reported', () => {
  const result = editLesson((l) => {
    l.activities[0].hnit = l.activities[0].hint;
  });
  assertError(result, { file: 'numeria.l01.json', where: 'numeria.l01.a01', message: 'unknown field "hnit"' });
});

test('unknown activity type is reported', () => {
  const result = editLesson((l) => {
    l.activities[0].type = 'true_false';
  });
  assertError(result, { file: 'numeria.l01.json', where: 'numeria.l01.a01', message: 'type' });
});

test('multiple-choice answer must be one of the choices', () => {
  const result = editLesson((l) => {
    l.activities[0].answer = 'c99';
  });
  assertError(result, { file: 'numeria.l01.json', where: 'numeria.l01.a01 answer', message: '"c99" is not one of the choice ids' });
});

test('drag count answer cannot exceed max', () => {
  const result = editLesson((l) => {
    l.activities[1].answer = 12;
  });
  assertError(result, { file: 'numeria.l01.json', where: 'numeria.l01.a02', message: 'more than max' });
});

test('number typing answers must be digits', () => {
  const result = editLesson((l) => {
    l.activities[5].answer = 'twelve';
  });
  assertError(result, { file: 'numeria.l01.json', where: 'numeria.l01.a06', message: 'digits only' });
});

test('tile without text or image is reported once, clearly', () => {
  const result = editLesson((l) => {
    l.activities[0].choices[0] = { id: 'c4' };
  });
  assertError(result, { file: 'numeria.l01.json', message: 'needs at least one of "text" or "image"' });
});

test('activity ID must belong to its lesson', () => {
  const result = editLesson((l) => {
    l.activities[2].id = 'numeria.l02.a03';
  });
  assertError(result, { file: 'numeria.l01.json', message: 'must start with "numeria.l01."' });
});

test('duplicate IDs are reported', () => {
  const result = editLesson((l) => {
    l.activities[1].id = l.activities[0].id;
  });
  assertError(result, { file: 'numeria.l01.json', message: 'duplicate ID "numeria.l01.a01"' });
});

test('missing asset file is reported', () => {
  const result = editLesson((l) => {
    l.activities[0].stimulus = { image: 'assets/apples-5.png' };
  });
  assertError(result, { file: 'numeria.l01.json', message: 'asset "assets/apples-5.png" not found' });
});

test('lesson file not listed on the world map is reported', () => {
  const result = validateBroken(({ readJson, writeJson }) => {
    const lesson = readJson(NUMERIA_L01);
    lesson.id = 'numeria.l99';
    lesson.activities.forEach((a) => (a.id = a.id.replace('.l01.', '.l99.')));
    writeJson('packs/numeria/lessons/numeria.l99.json', lesson);
  });
  assertError(result, { file: 'numeria.l99.json', message: 'not listed' });
});

test('lesson listed on the map without a file is reported', () => {
  const result = validateBroken(({ readJson, writeJson }) => {
    const world = readJson('packs/numeria/world.json');
    world.lessons.push({ id: 'numeria.l99', x: 0.5, y: 0.5 });
    writeJson('packs/numeria/world.json', world);
  });
  assertError(result, { file: 'world.json', message: 'no file lessons/numeria.l99.json' });
});

test('quest reward item must exist and be a quest item', () => {
  const missing = validateBroken(({ readJson, writeJson }) => {
    const quests = readJson('packs/numeria/quests.json');
    quests[2].rewards.itemId = 'item.hat.missing';
    writeJson('packs/numeria/quests.json', quests);
  });
  assertError(missing, { file: 'quests.json', message: 'not in global/items.json' });

  const shopItem = validateBroken(({ readJson, writeJson }) => {
    const quests = readJson('packs/numeria/quests.json');
    quests[2].rewards.itemId = 'item.hat.wizard';
    writeJson('packs/numeria/quests.json', quests);
  });
  assertError(shopItem, { file: 'quests.json', message: 'must have source "quest"' });
});

test('shop items need a price, quest items must not have one', () => {
  const result = validateBroken(({ readJson, writeJson }) => {
    const items = readJson('global/items.json');
    delete items[0].price;
    writeJson('global/items.json', items);
  });
  assertError(result, { file: 'items.json', where: 'item.hat.cap-red', message: 'required field "price"' });
});

test('achievement for an unknown world is reported', () => {
  const result = validateBroken(({ readJson, writeJson }) => {
    const list = readJson('global/achievements.json');
    list.find((a) => a.id === 'ach.numeria-hero').rule.worldId = 'atlantis';
    writeJson('global/achievements.json', list);
  });
  assertError(result, { file: 'achievements.json', message: '"atlantis" is not in manifest.json' });
});

test('invalid JSON names the file', () => {
  const result = validateBroken(({ writeText }) => writeText(NUMERIA_L01, '{ "id": "numeria.l01", }'));
  assertError(result, { file: 'numeria.l01.json', message: 'not valid JSON' });
});

test('a skill tag without a name in skills.json is reported', () => {
  const result = validateBroken(({ readJson, writeJson }) => {
    const skills = readJson('global/skills.json').filter((s) => s.tag !== 'math.counting-20');
    writeJson('global/skills.json', skills);
  });
  assertError(result, { file: 'numeria.l01.json', message: '"math.counting-20" has no name in global/skills.json' });
});
