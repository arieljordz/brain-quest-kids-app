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

// The committed test copy of the content (Phase 6.7c): the real content is a download.
const CONTENT_DIR = path.join(__dirname, '..', 'sample');
const NUMERIA_L01 = 'packs/numeria/lessons/numeria.l01.json';

/** Copies the test sample to a temp dir, lets `mutate` change it, returns validation result. */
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

test('the test sample has no errors', () => {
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

// ---------- paths (Phase 6.3a) ----------

/** Moves the world's lesson 10 into one more path, after its real paths. Returns the world and the new path's index. */
function withExtraPath(world) {
  const moved = world.lessons.pop();
  world.paths = [...world.paths, { id: 'extra', name: 'Extra', grades: [5, 6], lessons: [moved] }];
  return { world, extra: world.paths.length - 1 };
}

test('a world with one more path is valid', () => {
  const result = validateBroken(({ readJson, writeJson }) => {
    writeJson('packs/sproutspire/world.json', withExtraPath(readJson('packs/sproutspire/world.json')).world);
  });
  assert.deepEqual(result.errors, []);
});

test('a lesson listed in two paths is reported', () => {
  let extra;
  const result = validateBroken(({ readJson, writeJson }) => {
    const made = withExtraPath(readJson('packs/sproutspire/world.json'));
    extra = made.extra;
    made.world.paths[extra].lessons.push({ ...made.world.lessons[0] });
    writeJson('packs/sproutspire/world.json', made.world);
  });
  assertError(result, { file: 'world.json', where: `paths[${extra}].lessons[1]`, message: 'listed twice' });
});

test('a path may not be called "main"', () => {
  const result = validateBroken(({ readJson, writeJson }) => {
    const { world } = withExtraPath(readJson('packs/sproutspire/world.json'));
    world.paths[0].id = 'main';
    writeJson('packs/sproutspire/world.json', world);
  });
  assertError(result, { file: 'world.json', where: 'paths[0] id', message: 'first path' });
});

test('a quest for an unknown path is reported', () => {
  const result = validateBroken(({ readJson, writeJson }) => {
    const quests = readJson('packs/numeria/quests.json');
    quests[0].pathId = 'grades-9-10';
    writeJson('packs/numeria/quests.json', quests);
  });
  assertError(result, { file: 'quests.json', where: 'pathId', message: 'no path "grades-9-10"' });
});

test('a badge for an unknown path is reported', () => {
  const result = validateBroken(({ readJson, writeJson }) => {
    const list = readJson('global/achievements.json');
    list.find((a) => a.id === 'ach.numeria-hero').rule.pathId = 'grades-9-10';
    writeJson('global/achievements.json', list);
  });
  assertError(result, { file: 'achievements.json', where: 'rule.pathId', message: 'no path "grades-9-10"' });
});

// ---------- avoided words (Phase 6.7b) ----------

const HEARTHVALE_L01 = 'packs/hearthvale/lessons/hearthvale.l01.json';

test('a word Hearthvale avoids is reported, in any text a child sees or hears', () => {
  const result = validateBroken(({ readJson, writeJson }) => {
    const lesson = readJson(HEARTHVALE_L01);
    lesson.title = 'Your home';
    lesson.activities[0].hint = 'Ask a Stranger.';
    lesson.activities[1].prompt.speech = 'Count the coins';
    writeJson(HEARTHVALE_L01, lesson);
  });
  assertError(result, { file: 'hearthvale.l01.json', where: 'title', message: '"your home"' });
  assertError(result, { file: 'hearthvale.l01.json', where: 'hint', message: '"stranger"' });
  assertError(result, { file: 'hearthvale.l01.json', where: 'prompt.speech', message: '"coins"' });
});

test('avoided words match whole words only, and only in their world', () => {
  const result = validateBroken(({ readJson, writeJson }) => {
    const lesson = readJson(HEARTHVALE_L01);
    lesson.activities[0].hint = 'Fatima has a died-in-the-wool habit? No: diesel, dieting.'; // not "fat", "die"
    writeJson(HEARTHVALE_L01, lesson);
    const numeria = readJson(NUMERIA_L01);
    numeria.activities[0].hint = 'Count the coins.'; // Numeria may talk about coins
    writeJson(NUMERIA_L01, numeria);
  });
  assert.deepEqual(result.errors, []);
});

test('a broken word list is reported', () => {
  const result = validateBroken(({ writeJson }) => {
    writeJson('global/word-rules.json', { worlds: { hearthvale: ['ok', ''] } });
  });
  assertError(result, { file: 'word-rules.json', where: 'worlds.hearthvale', message: 'list of words' });
});

test("a world's text and its quests keep to its avoided words too (Phase 6.7d)", () => {
  const result = validateBroken(({ readJson, writeJson }) => {
    const world = readJson('packs/hearthvale/world.json');
    world.guide.description = 'Clover never talks to a stranger.';
    writeJson('packs/hearthvale/world.json', world);
    const quests = readJson('packs/hearthvale/quests.json');
    quests[0].completeText = 'You found the secret!';
    writeJson('packs/hearthvale/quests.json', quests);
    // Another world may use the same words.
    const numeria = readJson('packs/numeria/quests.json');
    numeria[0].story = 'A stranger hid a secret number.';
    writeJson('packs/numeria/quests.json', numeria);
  });
  assertError(result, { file: 'hearthvale/world.json', where: 'guide.description', message: '"stranger"' });
  assertError(result, { file: 'hearthvale/quests.json', where: 'completeText', message: '"secret"' });
  assert.ok(!result.errors.some((e) => e.file.includes('numeria')), JSON.stringify(result.errors));
});
