#!/usr/bin/env node
'use strict';
/**
 * Question releases in MongoDB Atlas (Phase 6.7a). Run from api/ (it uses MONGODB_URI in api/.env):
 *
 *   npm run content -- status                 what phones get now, and the last releases
 *   npm run content -- publish [--dry-run] [--note "..."]
 *                                             checks content/, then publishes the lessons that
 *                                             differ from Atlas as a new release (the first one
 *                                             holds every lesson)
 *   npm run content -- rollback <release> [--note "..."]
 *                                             a new release that brings every lesson back to how it
 *                                             was in <release>, then pulls it into content/
 *   npm run content -- pull                   writes the published lessons into content/
 *
 * After publish, rollback and pull, content/ matches Atlas and content/release.json holds the
 * release number, so an app built from it starts from that release. Nothing secret is printed.
 */
const fs = require('node:fs');
const path = require('node:path');
const { loadConfig } = require('../src/config');
const { connectDb, disconnectDb } = require('../src/config/db');
const ContentRelease = require('../src/models/ContentRelease');
const { allLessonIds } = require('../../shared/paths');
const {
  changedEntries,
  latestVersion,
  publishedLessons,
  sameLesson,
} = require('../../shared/content');

const ROOT = path.join(__dirname, '..', '..');
const CONTENT_DIR = path.join(ROOT, 'content');
const RELEASE_FILE = path.join(CONTENT_DIR, 'release.json');

const nLessons = (n) => `${n} lesson${n === 1 ? '' : 's'}`;
const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const lessonFile = (lessonId) =>
  path.join(CONTENT_DIR, 'packs', lessonId.split('.')[0], 'lessons', `${lessonId}.json`);

/** Every lesson in content/ (each world's paths), lessonId → lesson. */
function repoLessons() {
  const lessons = new Map();
  for (const worldId of readJson(path.join(CONTENT_DIR, 'manifest.json')).worlds) {
    const world = readJson(path.join(CONTENT_DIR, 'packs', worldId, 'world.json'));
    for (const id of allLessonIds(world)) lessons.set(id, readJson(lessonFile(id)));
  }
  return lessons;
}

/** Runs the content checks (npm run validate-content); stops on any error. */
function checkContent() {
  const { validateContent } = require('../../content/scripts/validate');
  const { errors, stats } = validateContent(CONTENT_DIR);
  if (errors.length) {
    for (const e of errors.slice(0, 20)) console.error(`  ✖ ${e.file} ${e.where}: ${e.message}`);
    throw new Error(`content/ has ${errors.length} error(s). Fix them before publishing.`);
  }
  console.log(`✔ content/ is valid: ${stats.lessons} lessons, ${stats.activities} questions.`);
}

function writeReleaseFile(release) {
  fs.writeFileSync(RELEASE_FILE, `${JSON.stringify({ release }, null, 2)}\n`);
  const { buildIndex, OUTPUT } = require('../../content/scripts/build-index');
  fs.writeFileSync(OUTPUT, buildIndex());
}

const loadReleases = () => ContentRelease.find().sort({ version: 1 }).lean();

/** "numeria.l03: title, a05, a11 (new)" for the summary. */
function describeChange(entry, before) {
  if (!before) return `${entry.lessonId} (new)`;
  const was = new Map(before.activities.map((a) => [a.id, a]));
  const parts = [];
  if (entry.lesson.title !== before.title) parts.push('title');
  if (entry.lesson.goal !== before.goal) parts.push('goal');
  for (const a of entry.lesson.activities) {
    if (!was.has(a.id)) parts.push(`${a.id.split('.').pop()} (new)`);
    else if (!sameLesson(was.get(a.id), a)) parts.push(a.id.split('.').pop());
  }
  const now = new Set(entry.lesson.activities.map((a) => a.id));
  for (const id of was.keys()) if (!now.has(id)) parts.push(`${id.split('.').pop()} (removed)`);
  return `${entry.lessonId}: ${parts.join(', ') || 'other fields'}`;
}

function printChanges(entries, published) {
  for (const e of entries.slice(0, 40)) {
    console.log(`  • ${describeChange(e, published.get(e.lessonId)?.lesson)}`);
  }
  if (entries.length > 40) console.log(`  … and ${entries.length - 40} more`);
}

async function status() {
  const releases = await loadReleases();
  if (!releases.length) {
    console.log('No release in Atlas yet: phones play the questions built into the app.');
    console.log('Run `npm run content -- publish` to load content/ as release 1.');
    return;
  }
  const lessons = publishedLessons(releases);
  const worlds = new Set([...lessons.values()].map((l) => l.worldId));
  const questions = [...lessons.values()].reduce((n, l) => n + l.lesson.activities.length, 0);
  console.log(
    `Release ${latestVersion(releases)}: ${worlds.size} worlds, ${lessons.size} lessons, ${questions} questions.`,
  );
  console.log(`content/release.json: ${readJson(RELEASE_FILE).release}`);
  console.log('\nLast releases:');
  for (const r of releases.slice(-10).reverse()) {
    const when = new Date(r.createdAt).toISOString().slice(0, 16).replace('T', ' ');
    const note = r.note ? ` · ${r.note}` : '';
    console.log(
      `  ${r.version} · ${when} UTC · ${r.source} · ${nLessons(r.lessons.length)}${note}`,
    );
  }
}

async function publish({ dryRun, note }) {
  checkContent();
  const releases = await loadReleases();
  const published = publishedLessons(releases);
  const entries = changedEntries(published, repoLessons());
  if (!entries.length) {
    console.log(
      `Nothing to publish: Atlas already matches content/ (release ${latestVersion(releases)}).`,
    );
    return;
  }
  const version = latestVersion(releases) + 1;
  const source = releases.length ? 'publish' : 'import';
  console.log(
    `${dryRun ? 'Would publish' : 'Publishing'} release ${version} (${nLessons(entries.length)}):`,
  );
  if (source === 'publish') printChanges(entries, published);
  if (dryRun) return;
  await ContentRelease.create({ version, source, note: note ?? '', lessons: entries });
  writeReleaseFile(version);
  console.log(`✔ Release ${version} published. Phones get it the next time the game opens.`);
}

async function pull({ quiet = false } = {}) {
  const releases = await loadReleases();
  if (!releases.length) throw new Error('No release in Atlas to pull.');
  const repo = repoLessons();
  let written = 0;
  for (const [lessonId, { lesson }] of publishedLessons(releases)) {
    if (!repo.has(lessonId)) {
      console.warn(`  ! ${lessonId} is not on any world map in content/; skipped.`);
      continue;
    }
    if (sameLesson(repo.get(lessonId), lesson)) continue;
    fs.writeFileSync(lessonFile(lessonId), `${JSON.stringify(lesson, null, 2)}\n`);
    if (!quiet) console.log(`  • ${lessonId}`);
    written += 1;
  }
  const version = latestVersion(releases);
  writeReleaseFile(version);
  console.log(`✔ content/ matches release ${version} (${written} lesson files written).`);
}

async function rollback({ target, note }) {
  const releases = await loadReleases();
  const current = latestVersion(releases);
  if (!releases.some((r) => r.version === target))
    throw new Error(`There is no release ${target}.`);
  if (target === current) throw new Error(`Release ${target} is already the newest.`);
  const published = publishedLessons(releases);
  const wanted = new Map(
    [...publishedLessons(releases, { upTo: target })].map(([id, e]) => [id, e.lesson]),
  );
  const entries = changedEntries(published, wanted);
  if (!entries.length) {
    console.log(`Nothing to roll back: the lessons already match release ${target}.`);
    return;
  }
  const version = current + 1;
  console.log(`Release ${version} brings ${nLessons(entries.length)} back to release ${target}:`);
  printChanges(entries, published);
  await ContentRelease.create({
    version,
    source: 'rollback',
    note: note ?? `Back to release ${target}`,
    lessons: entries,
  });
  console.log(`✔ Release ${version} published.`);
  await pull({ quiet: true });
}

function parseArgs(argv) {
  const [command, ...rest] = argv;
  const opts = { command, dryRun: rest.includes('--dry-run') };
  const noteAt = rest.indexOf('--note');
  if (noteAt !== -1) opts.note = String(rest[noteAt + 1] ?? '').slice(0, 200);
  if (command === 'rollback') opts.target = Number(rest.find((a) => /^\d+$/.test(a)));
  return opts;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const commands = { status, publish, pull, rollback };
  if (!commands[opts.command] || (opts.command === 'rollback' && !opts.target)) {
    console.log(fs.readFileSync(__filename, 'utf8').split('\n').slice(3, 17).join('\n'));
    process.exitCode = 1;
    return;
  }
  const config = loadConfig();
  await connectDb(config.mongodbUri);
  try {
    await commands[opts.command](opts);
  } finally {
    await disconnectDb();
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error(`\n✖ ${err.message}\n`);
    process.exit(1);
  });
}

module.exports = { repoLessons, describeChange, parseArgs };
