#!/usr/bin/env node
/**
 * Validates every content file in content/ against the JSON Schemas in content/schema/,
 * then runs cross-file checks the schemas can't express (IDs match files, answers exist,
 * lessons are listed on their world map, asset files exist, a world's avoided words...).
 *
 * Usage:  npm run validate-content            (validates ./content)
 *         node content/scripts/validate.js <contentDir>
 *
 * Exit code 0 = no errors (warnings allowed), 1 = errors found.
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const SCHEMA_FILES = [
  'common.schema.json',
  'activity.schema.json',
  'lesson.schema.json',
  'world.schema.json',
  'quests.schema.json',
  'achievements.schema.json',
  'avatars.schema.json',
  'skills.schema.json',
  'manifest.schema.json',
];
const SCHEMA_BASE = 'https://example.com/brainquest/schema/';
// Maps activity.schema.json $defs names to the "type" values authors write.
const ACTIVITY_TYPE_NAMES = {
  multipleChoice: 'multiple_choice',
  dragDrop: 'drag_drop',
  matching: 'matching',
  typing: 'typing',
};
const MIN_ACTIVITIES = 8;
const MAX_ACTIVITIES = 12;

// Compiled schemas, kept between calls (the question editor checks drafts often, Phase 6.7b).
const compiled = new Map();

/**
 * Checks a content folder. `Ajv` lets a caller pass its own copy of ajv/dist/2020: the API on
 * Render installs only its own packages, not the repository root's (Phase 6.7b).
 */
function validateContent(contentDir, { Ajv } = {}) {
  const root = path.resolve(contentDir);
  const errors = [];
  const warnings = [];
  const stats = { worlds: 0, lessons: 0, activities: 0, quests: 0, achievements: 0, avatars: 0, skills: 0 };
  const displayRoot = path.dirname(root);
  const rel = (file) => path.relative(displayRoot, file).split(path.sep).join('/');
  const error = (file, where, message) => errors.push({ file: rel(file), where, message });
  const warn = (file, where, message) => warnings.push({ file: rel(file), where, message });

  // ---------- schemas ----------
  // strictRequired/strictTypes are off because fields are declared inside oneOf/allOf branches,
  // which those two checks don't follow. Other strict checks (unknown keywords etc.) stay on.
  // The schemas and word rules are code, kept in the repo's content/ (Phase 6.7c): a folder without
  // its own (a downloaded or throwaway copy, the test sample) uses those.
  const REPO_DIR = path.join(__dirname, '..');
  const schemaDir = fs.existsSync(path.join(root, 'schema')) ? path.join(root, 'schema') : path.join(REPO_DIR, 'schema');
  const schemaKey = SCHEMA_FILES.map((name) => fs.readFileSync(path.join(schemaDir, name), 'utf8')).join('\n');
  if (!compiled.has(schemaKey)) {
    const Ajv2020 = Ajv ?? require('ajv/dist/2020');
    const ajv = new Ajv2020({ allErrors: true, verbose: true, discriminator: true, strict: true, strictRequired: false, strictTypes: false });
    for (const name of SCHEMA_FILES) {
      ajv.addSchema(JSON.parse(fs.readFileSync(path.join(schemaDir, name), 'utf8')));
    }
    const made = {};
    for (const name of SCHEMA_FILES) made[name.replace('.schema.json', '')] = ajv.getSchema(SCHEMA_BASE + name);
    compiled.clear();
    compiled.set(schemaKey, made);
  }
  const validators = compiled.get(schemaKey);

  function readJson(file) {
    if (!fs.existsSync(file)) {
      error(file, '', 'file is missing');
      return undefined;
    }
    try {
      return JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch (e) {
      error(file, '', `is not valid JSON: ${e.message}`);
      return undefined;
    }
  }

  function check(kind, file, data, describe) {
    const validate = validators[kind];
    if (validate(data)) return true;
    for (const e of formatAjvErrors(validate.errors)) {
      error(file, describe ? describe(e.path) : e.path, e.message);
    }
    return false;
  }

  // Every ID in the content must be unique, across all files.
  const seenIds = new Map();
  function claimId(id, file, where) {
    if (typeof id !== 'string') return;
    if (seenIds.has(id)) error(file, where, `duplicate ID "${id}" (also used in ${seenIds.get(id)})`);
    else seenIds.set(id, rel(file));
  }

  function checkAsset(baseDir, assetPath, file, where) {
    if (assetPath && !fs.existsSync(path.join(baseDir, assetPath))) {
      error(file, where, `asset "${assetPath}" not found in ${rel(baseDir)}/`);
    }
  }

  // ---------- global files ----------
  const manifestFile = path.join(root, 'manifest.json');
  const manifest = readJson(manifestFile);
  const manifestOk = manifest !== undefined && check('manifest', manifestFile, manifest);
  const worldIds = manifestOk ? manifest.worlds : [];

  const globalDir = path.join(root, 'global');
  const avatarsFile = path.join(globalDir, 'avatars.json');
  const avatars = readJson(avatarsFile);
  if (avatars !== undefined && check('avatars', avatarsFile, avatars, (p) => describeIndex(avatars, p))) {
    avatars.forEach((a, i) => {
      claimId(a.id, avatarsFile, `[${i}] ${a.id}`);
      checkAsset(globalDir, a.image, avatarsFile, `[${i}] ${a.id} image`);
    });
    stats.avatars = avatars.length;
  }

  // Skill names for the parent report: every tag a lesson uses needs one (checked per activity).
  const skillsFile = path.join(globalDir, 'skills.json');
  const skills = readJson(skillsFile);
  const skillNames = new Map();
  if (skills !== undefined && check('skills', skillsFile, skills, (p) => describeIndex(skills, p))) {
    skills.forEach((sk, i) => {
      if (skillNames.has(sk.tag)) error(skillsFile, `[${i}] ${sk.tag}`, 'this tag is listed twice');
      skillNames.set(sk.tag, sk.name);
    });
    stats.skills = skills.length;
  }
  const usedTags = new Set();
  const pathRefs = []; // { file, where, worldId, pathId }: badge rules naming a world's path
  const worldPaths = new Map(); // worldId → ids of its extra paths

  const achievementsFile = path.join(globalDir, 'achievements.json');
  const achievements = readJson(achievementsFile);
  if (achievements !== undefined && check('achievements', achievementsFile, achievements, (p) => describeIndex(achievements, p))) {
    achievements.forEach((a, i) => {
      const where = `[${i}] ${a.id}`;
      claimId(a.id, achievementsFile, where);
      if (a.rule.worldId && !worldIds.includes(a.rule.worldId)) {
        error(achievementsFile, `${where} rule.worldId`, `world "${a.rule.worldId}" is not in manifest.json`);
      }
      // A rule's pathId is checked once the worlds are read.
      if (a.rule.pathId) pathRefs.push({ file: achievementsFile, where: `${where} rule.pathId`, worldId: a.rule.worldId, pathId: a.rule.pathId });
      checkAsset(globalDir, a.icon, achievementsFile, `${where} icon`);
    });
    stats.achievements = achievements.length;
  }

  // Words a world's lessons must not use (Phase 6.7b; Hearthvale's gentle rules).
  const wordRulesFile = fs.existsSync(path.join(globalDir, 'word-rules.json'))
    ? path.join(globalDir, 'word-rules.json')
    : path.join(REPO_DIR, 'global', 'word-rules.json');
  const wordRules = new Map();
  if (fs.existsSync(wordRulesFile)) {
    const rules = readJson(wordRulesFile);
    for (const [worldId, words] of Object.entries(rules?.worlds ?? {})) {
      if (!Array.isArray(words) || !words.every((w) => typeof w === 'string' && w.trim())) {
        error(wordRulesFile, `worlds.${worldId}`, 'must be a list of words');
        continue;
      }
      wordRules.set(worldId, words.map((w) => ({ word: w, re: new RegExp(`(^|[^a-z0-9])${escapeRegExp(w)}($|[^a-z0-9])`, 'i') })));
    }
  }

  // ---------- world packs ----------
  const packsDir = path.join(root, 'packs');
  if (fs.existsSync(packsDir)) {
    for (const dir of fs.readdirSync(packsDir)) {
      if (fs.statSync(path.join(packsDir, dir)).isDirectory() && !worldIds.includes(dir)) {
        warn(path.join(packsDir, dir), '', 'pack folder is not listed in manifest.json, so it will not be loaded');
      }
    }
  }

  for (const worldId of worldIds) {
    const packDir = path.join(packsDir, worldId);
    const worldFile = path.join(packDir, 'world.json');
    const world = readJson(worldFile);
    if (world === undefined || !check('world', worldFile, world)) continue;
    stats.worlds++;

    claimId(world.id, worldFile, 'id');
    if (world.id !== worldId) error(worldFile, 'id', `"${world.id}" must match its folder name "${worldId}"`);
    checkAsset(packDir, world.guide.image, worldFile, 'guide.image');
    checkAsset(packDir, world.theme.mapBackground, worldFile, 'theme.mapBackground');
    checkAsset(packDir, world.theme.music, worldFile, 'theme.music');
    // The world's own text keeps to its avoided words too (Phase 6.7d: the editor can change it).
    avoidWords(worldId, worldFile, [
      ['name', world.name],
      ['description', world.description],
      ['guide.name', world.guide.name],
      ['guide.description', world.guide.description],
      ...(world.paths ?? []).map((p, i) => [`paths[${i}] name`, p.name]),
    ]);

    // Paths: "lessons" is the first path, "paths" holds any more (Phase 6.3a).
    const extraPaths = world.paths ?? [];
    const pathLessons = new Map([[undefined, world.lessons], ...extraPaths.map((p) => [p.id, p.lessons])]);
    worldPaths.set(worldId, new Set(extraPaths.map((p) => p.id)));
    extraPaths.forEach((p, i) => {
      if (extraPaths.findIndex((o) => o.id === p.id) !== i) error(worldFile, `paths[${i}] id`, `path "${p.id}" is listed twice`);
      if (p.id === 'main') error(worldFile, `paths[${i}] id`, '"main" is the first path ("lessons"); pick another id');
    });

    // Lessons: every listed lesson has a file, every file is listed, in one path only.
    const lessonsDir = path.join(packDir, 'lessons');
    const entries = [
      ...world.lessons.map((entry, i) => ({ entry, where: `lessons[${i}]` })),
      ...extraPaths.flatMap((p, pi) => p.lessons.map((entry, i) => ({ entry, where: `paths[${pi}].lessons[${i}]` }))),
    ];
    const listed = entries.map(({ entry }) => entry.id);
    const lessonFiles = fs.existsSync(lessonsDir)
      ? fs.readdirSync(lessonsDir).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5))
      : [];
    for (const file of lessonFiles) {
      if (!listed.includes(file)) {
        error(path.join(lessonsDir, `${file}.json`), '', `lesson file is not listed in ${worldId}/world.json "lessons" or "paths"`);
      }
    }

    entries.forEach(({ entry, where }, i) => {
      if (!entry.id.startsWith(`${worldId}.`)) error(worldFile, where, `lesson "${entry.id}" must start with "${worldId}."`);
      if (listed.indexOf(entry.id) !== i) error(worldFile, where, `lesson "${entry.id}" is listed twice`);
    });

    for (const lessonId of new Set(listed)) {
      const lessonFile = path.join(lessonsDir, `${lessonId}.json`);
      if (!fs.existsSync(lessonFile)) {
        error(worldFile, `lessons ${lessonId}`, `no file lessons/${lessonId}.json`);
        continue;
      }
      const lesson = readJson(lessonFile);
      if (lesson === undefined) continue;
      if (!check('lesson', lessonFile, lesson, (p) => describeActivity(lesson, p))) continue;
      stats.lessons++;
      checkLesson(lesson, lessonFile, packDir, worldId);
    }

    // Quests
    const questsFile = path.join(packDir, 'quests.json');
    if (fs.existsSync(questsFile)) {
      const quests = readJson(questsFile);
      if (quests !== undefined && check('quests', questsFile, quests, (p) => describeIndex(quests, p))) {
        quests.forEach((q, i) => {
          const where = `[${i}] ${q.id}`;
          claimId(q.id, questsFile, where);
          if (q.worldId !== worldId) error(questsFile, `${where} worldId`, `must be "${worldId}"`);
          if (!q.id.startsWith(`${worldId}.`)) error(questsFile, `${where} id`, `must start with "${worldId}."`);
          avoidWords(worldId, questsFile, [
            [`${where} title`, q.title],
            [`${where} story`, q.story],
            [`${where} completeText`, q.completeText],
          ]);
          if (!pathLessons.has(q.pathId)) {
            error(questsFile, `${where} pathId`, `${worldId} has no path "${q.pathId}" in world.json "paths"`);
            return;
          }
          const n = pathLessons.get(q.pathId).length;
          const scope = q.pathId ? `${worldId} path "${q.pathId}"` : worldId;
          const { type, count } = q.goal;
          if ((type === 'complete_lessons' || type === 'perfect_lessons') && count > n) {
            warn(questsFile, where, `needs ${count} lessons but ${scope} has only ${n}, so it can't be completed yet`);
          }
          if (type === 'earn_stars' && count > n * 3) {
            warn(questsFile, where, `needs ${count} stars but ${scope} has only ${n * 3} available, so it can't be completed yet`);
          }
        });
        stats.quests += quests.length;
      }
    } else {
      warn(packDir, '', 'no quests.json');
    }
  }

  for (const ref of pathRefs) {
    const paths = worldPaths.get(ref.worldId);
    if (paths && !paths.has(ref.pathId)) error(ref.file, ref.where, `${ref.worldId} has no path "${ref.pathId}" in world.json "paths"`);
  }

  /** Errors for any of `texts` ([where, text]) that uses a word the world avoids. */
  function avoidWords(worldId, file, texts) {
    const avoided = wordRules.get(worldId);
    if (!avoided) return;
    for (const [where, text] of texts) {
      if (typeof text !== 'string') continue;
      for (const { word, re } of avoided) if (re.test(text)) error(file, where, `uses "${word}", which ${worldId} avoids (global/word-rules.json)`);
    }
  }

  function checkLesson(lesson, file, packDir, worldId) {
    claimId(lesson.id, file, 'id');
    if (path.basename(file, '.json') !== lesson.id) error(file, 'id', `"${lesson.id}" must match the file name`);
    if (lesson.worldId !== worldId) error(file, 'worldId', `must be "${worldId}"`);
    const n = lesson.activities.length;
    if (n < MIN_ACTIVITIES || n > MAX_ACTIVITIES) {
      warn(file, 'activities', `has ${n} activities; the GDD asks for ${MIN_ACTIVITIES}-${MAX_ACTIVITIES}`);
    }

    const avoided = wordRules.get(worldId);
    if (avoided) {
      for (const [where, text] of [['title', lesson.title], ['goal', lesson.goal]]) {
        for (const { word, re } of avoided) if (re.test(text)) error(file, where, `uses "${word}", which ${worldId} avoids (global/word-rules.json)`);
      }
    }

    lesson.activities.forEach((a, i) => {
      stats.activities++;
      if (avoided) {
        for (const { field, text } of wordsOf(a)) {
          for (const { word, re } of avoided) {
            if (re.test(text)) error(file, `activity ${a.id} ${field}`, `uses "${word}", which ${worldId} avoids (global/word-rules.json)`);
          }
        }
      }
      const where = `activity ${a.id}`;
      claimId(a.id, file, where);
      if (!a.id.startsWith(`${lesson.id}.`)) error(file, `${where} id`, `must start with "${lesson.id}."`);
      for (const tag of a.skillTags) {
        usedTags.add(tag);
        if (skills !== undefined && !skillNames.has(tag)) {
          error(file, `${where} skillTags`, `"${tag}" has no name in global/skills.json, so parents would see the raw tag`);
        }
        if (!lesson.skillTags.includes(tag)) {
          warn(file, `${where} skillTags`, `"${tag}" is not in the lesson's skillTags, so parent reports won't group it with this lesson`);
        }
      }

      for (const asset of collectAssets(a)) checkAsset(packDir, asset.value, file, `${where} ${asset.path}`);

      const dupes = (list, label) => {
        const ids = list.map((x) => x.id);
        ids.forEach((id, j) => {
          if (ids.indexOf(id) !== j) error(file, where, `${label} id "${id}" is used twice`);
        });
        return ids;
      };

      switch (a.type) {
        case 'multiple_choice': {
          const ids = dupes(a.choices, 'choice');
          if (!ids.includes(a.answer)) error(file, `${where} answer`, `"${a.answer}" is not one of the choice ids (${ids.join(', ')})`);
          break;
        }
        case 'drag_drop': {
          if (a.mode === 'sort') {
            const targetIds = dupes(a.targets, 'target');
            dupes(a.items, 'item');
            for (const item of a.items) {
              if (!targetIds.includes(item.target)) {
                error(file, `${where} items`, `item "${item.id}" has target "${item.target}", which is not one of the targets (${targetIds.join(', ')})`);
              }
            }
            for (const t of targetIds) {
              if (!a.items.some((item) => item.target === t)) warn(file, where, `target "${t}" has no items`);
            }
          } else if (a.mode === 'order') {
            dupes(a.items, 'item');
          } else if (a.mode === 'count' && a.answer > a.max) {
            error(file, `${where} answer`, `answer ${a.answer} is more than max ${a.max}`);
          }
          break;
        }
        case 'matching':
          dupes(a.pairs, 'pair');
          break;
        case 'typing': {
          const answers = [a.answer, ...(a.accept || [])];
          if (a.input === 'number') {
            for (const ans of answers) {
              if (!/^[0-9]+$/.test(ans)) error(file, `${where} answer`, `"${ans}" must be digits only when input is "number"`);
            }
          }
          if (a.maxLength) {
            for (const ans of answers) {
              if (ans.length > a.maxLength) error(file, `${where} maxLength`, `answer "${ans}" is longer than maxLength ${a.maxLength}`);
            }
          }
          break;
        }
        default:
          break;
      }
    });
  }

  for (const tag of skillNames.keys()) {
    if (!usedTags.has(tag)) warn(skillsFile, tag, 'no activity uses this skill');
  }

  return { errors, warnings, stats };
}

// ---------- helpers ----------

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, (c) => `\\${c}`);

// Fields that hold IDs or settings, not words a child reads or hears.
const NOT_WORDS = new Set(['id', 'type', 'mode', 'target', 'skillTags', 'image', 'input']);

/** Every text in an activity a child sees or hears, with where it is. */
function wordsOf(activity) {
  const out = [];
  const walk = (value, field) => {
    if (typeof value === 'string') out.push({ field, text: value });
    else if (Array.isArray(value)) value.forEach((v, i) => walk(v, `${field}[${i}]`));
    else if (value && typeof value === 'object') {
      for (const [k, v] of Object.entries(value)) {
        if (NOT_WORDS.has(k)) continue;
        // A multiple-choice answer is a choice ID; a typed answer is a word.
        if (k === 'answer' && activity.type === 'multiple_choice') continue;
        walk(v, field ? `${field}.${k}` : k);
      }
    }
  };
  walk(activity, '');
  return out;
}

/** Turns Ajv errors into short messages, merging "needs text or image" style anyOf noise. */
function formatAjvErrors(ajvErrors) {
  const out = [];
  const anyOfPaths = new Set(ajvErrors.filter((e) => e.keyword === 'anyOf').map((e) => e.instancePath));
  for (const e of ajvErrors) {
    const p = e.instancePath || '(top level)';
    if (e.keyword === 'required' && anyOfPaths.has(e.instancePath) && e.schemaPath.includes('anyOf')) continue;
    if (e.keyword === 'anyOf') {
      out.push({ path: p, message: 'needs at least one of "text" or "image"' });
    } else if (e.keyword === 'required') {
      out.push({ path: p, message: `is missing required field "${e.params.missingProperty}"` });
    } else if (e.keyword === 'additionalProperties' || e.keyword === 'unevaluatedProperties') {
      const extra = e.params.additionalProperty || e.params.unevaluatedProperty;
      out.push({ path: p, message: `has unknown field "${extra}" (check the spelling)` });
    } else if (e.keyword === 'discriminator') {
      const allowed = (e.parentSchema.oneOf || [])
        .map((s) => (s.$ref ? s.$ref.split('/').pop() : s.properties && s.properties[e.params.tag] && s.properties[e.params.tag].const))
        .filter(Boolean)
        .map((name) => ACTIVITY_TYPE_NAMES[name] || name);
      out.push({
        path: p,
        message:
          e.params.error === 'mapping'
            ? `has an unknown "${e.params.tag}" value "${e.params.tagValue}"${allowed.length ? ` (use one of: ${allowed.join(', ')})` : ''}`
            : e.message,
      });
    } else if (e.keyword === 'enum') {
      out.push({ path: p, message: `must be one of: ${e.params.allowedValues.join(', ')}` });
    } else if (e.keyword === 'pattern') {
      out.push({ path: p, message: `has the wrong format (${e.parentSchema.description || e.params.pattern})` });
    } else if (e.keyword === 'if' || e.keyword === 'oneOf') {
      continue; // the specific errors inside are reported instead
    } else {
      out.push({ path: p, message: e.message });
    }
  }
  return dedupe(out);
}

function dedupe(list) {
  const seen = new Set();
  return list.filter((x) => {
    const key = `${x.path}|${x.message}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** "/activities/3/prompt" -> "activity numeria.l01.a04 /prompt" */
function describeActivity(lesson, p) {
  const m = /^\/activities\/(\d+)(.*)$/.exec(p);
  if (!m) return p;
  const a = Array.isArray(lesson.activities) ? lesson.activities[Number(m[1])] : undefined;
  const name = a && a.id ? a.id : `#${Number(m[1]) + 1}`;
  return `activity ${name}${m[2] ? ' ' + m[2] : ''}`;
}

/** "/2/rule" -> "[2] ach.star-hoarder /rule" */
function describeIndex(list, p) {
  const m = /^\/(\d+)(.*)$/.exec(p);
  if (!m || !Array.isArray(list)) return p;
  const x = list[Number(m[1])];
  return `[${m[1]}]${x && x.id ? ' ' + x.id : ''}${m[2] ? ' ' + m[2] : ''}`;
}

/** Finds every "image" asset path anywhere inside an activity. */
function collectAssets(obj, prefix = '') {
  const found = [];
  if (Array.isArray(obj)) {
    obj.forEach((v, i) => found.push(...collectAssets(v, `${prefix}[${i}]`)));
  } else if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) {
      const p = prefix ? `${prefix}.${k}` : k;
      if (k === 'image' && typeof v === 'string') found.push({ path: p, value: v });
      else found.push(...collectAssets(v, p));
    }
  }
  return found;
}

function printReport({ errors, warnings, stats }) {
  const line = (x) => `  ${x.file}${x.where ? `  ${x.where}` : ''}\n    ${x.message}`;
  if (errors.length) {
    console.log(`\n✖ ${errors.length} error(s):`);
    errors.forEach((e) => console.log(line(e)));
  }
  if (warnings.length) {
    console.log(`\n⚠ ${warnings.length} warning(s):`);
    warnings.forEach((w) => console.log(line(w)));
  }
  console.log(
    `\nChecked ${stats.worlds} worlds, ${stats.lessons} lessons, ${stats.activities} activities, ` +
      `${stats.quests} quests, ${stats.achievements} achievements, ${stats.avatars} avatars, ${stats.skills} skills.`,
  );
  console.log(errors.length ? '✖ Content is NOT valid.' : '✔ Content is valid.');
}

module.exports = { validateContent };

if (require.main === module) {
  const dir = process.argv[2] || path.join(__dirname, '..');
  const result = validateContent(dir);
  // The app bundles the packs through a generated index; make sure it matches the files.
  if (!process.argv[2] && !result.errors.length) {
    const { isIndexCurrent } = require('./build-index');
    if (!isIndexCurrent()) {
      result.errors.push({
        file: 'app/src/content/packs.generated.js',
        message: 'is out of date with content/. Run `npm run content:index`.',
      });
    }
  }
  printReport(result);
  process.exitCode = result.errors.length ? 1 : 0;
}
