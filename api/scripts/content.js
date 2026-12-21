#!/usr/bin/env node
'use strict';
/**
 * The content in MongoDB Atlas (Phases 6.7a–6.7c). Run from api/ (it uses MONGODB_URI in api/.env):
 *
 *   npm run content -- status                 what phones get now, and the last releases
 *   npm run content -- pull                   writes everything published into content/
 *   npm run content -- publish [--dry-run] [--note "..."]
 *                                             checks content/, then publishes what differs from
 *                                             Atlas as a new release
 *   npm run content -- rollback <release> [--note "..."]
 *                                             a new release that brings everything back to how it
 *                                             was in <release>, then pulls it into content/
 *
 * The content is lessons, worlds, quests, badges, skill names and avatars. Its files in content/
 * are a working copy that git ignores: pull, edit, publish. Publish refuses while Atlas is ahead
 * of content/ (e.g. after the dashboard's question editor), so it never undoes changes: pull first.
 * Publish, roll back and pull write content/release.json and the app's pack index. Nothing secret
 * is printed.
 */
const fs = require('node:fs');
const path = require('node:path');
const { loadConfig } = require('../src/config');
const { connectDb, disconnectDb } = require('../src/config/db');
const { CONTENT_DIR } = require('../src/config/content');
const { latestVersion, publishedDocuments, publishedLessons } = require('../../shared/content');
const {
  readContentSet,
  writeContentSet,
  writeReleaseFile: writeRelease,
} = require('../../content/scripts/contentSet');
const {
  loadReleases,
  describeChange: describeLessonChange,
  publishContent,
  rollbackTo,
} = require('../src/services/releaseService');

const RELEASE_FILE = path.join(CONTENT_DIR, 'release.json');

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** Every lesson in the content folder, lessonId → lesson. */
const repoLessons = () => readContentSet(CONTENT_DIR).lessons;

/** Runs the content checks (npm run validate-content); stops on any error. */
function checkContent() {
  const { validateContent } = require('../../content/scripts/validate');
  const { errors, stats } = validateContent(CONTENT_DIR);
  if (errors.length) {
    for (const e of errors.slice(0, 20)) console.error(`  ✖ ${e.file} ${e.where}: ${e.message}`);
    throw new Error(`content/ has ${errors.length} error(s). Fix them before publishing.`);
  }
  console.log(
    `✔ content/ is valid: ${stats.worlds} worlds, ${stats.lessons} lessons, ` +
      `${stats.activities} questions, ${stats.quests} quests, ${stats.achievements} badges.`,
  );
}

function writeReleaseFile(release) {
  writeRelease(CONTENT_DIR, release);
  const { buildIndex, OUTPUT } = require('../../content/scripts/build-index');
  fs.writeFileSync(OUTPUT, buildIndex());
}

const repoRelease = () =>
  fs.existsSync(RELEASE_FILE) ? JSON.parse(fs.readFileSync(RELEASE_FILE, 'utf8')).release : 0;

/** "numeria.l03: title, a05, a11 (new)" for the summary. */
const describeChange = (entry, before) =>
  describeLessonChange(entry.lessonId, entry.lesson, before);

function printChanges({ entries, documents, published, publishedDocuments: docsNow }) {
  const lines = [
    ...documents.map((d) => `${d.key}${docsNow.has(d.key) ? '' : ' (new)'}`),
    ...entries.map((e) => describeChange(e, published.get(e.lessonId)?.lesson)),
  ];
  for (const line of lines.slice(0, 40)) console.log(`  • ${line}`);
  if (lines.length > 40) console.log(`  … and ${lines.length - 40} more`);
}

/** Totals of the content, for status. */
function totals(lessons, documents) {
  const worlds = [...documents.keys()].filter((k) => k.startsWith('world:')).length;
  const quests = [...documents]
    .filter(([k]) => k.startsWith('quests:'))
    .reduce((n, [, list]) => n + list.length, 0);
  const questions = [...lessons.values()].reduce((n, l) => n + l.activities.length, 0);
  return (
    `${plural(worlds, 'world')}, ${plural(lessons.size, 'lesson')}, ` +
    `${plural(questions, 'question')}, ${plural(quests, 'quest')}, ` +
    `${plural(documents.get('achievements')?.length ?? 0, 'badge')}, ` +
    `${plural(documents.get('skills')?.length ?? 0, 'skill')}, ` +
    `${plural(documents.get('avatars')?.length ?? 0, 'avatar')}`
  );
}

const asData = (map, field) => new Map([...map].map(([k, e]) => [k, e[field]]));

async function status() {
  const releases = await loadReleases();
  if (!releases.length) {
    console.log('No release in Atlas yet. Run `npm run content -- publish` to load content/.');
    return;
  }
  const lessons = asData(publishedLessons(releases), 'lesson');
  const documents = asData(publishedDocuments(releases), 'data');
  console.log(`Release ${latestVersion(releases)}: ${totals(lessons, documents)}.`);
  console.log(`content/release.json: ${repoRelease()}`);
  console.log('\nLast releases:');
  for (const r of releases.slice(-10).reverse()) {
    const when = new Date(r.createdAt).toISOString().slice(0, 16).replace('T', ' ');
    const note = r.note ? ` · ${r.note}` : '';
    const docs = r.documents?.length ? ` + ${plural(r.documents.length, 'other file')}` : '';
    const lessonCount = plural(r.lessons.length, 'lesson');
    console.log(`  ${r.version} · ${when} UTC · ${r.source} · ${lessonCount}${docs}${note}`);
  }
}

async function publish({ dryRun, note }) {
  checkContent();
  const latest = latestVersion(await loadReleases());
  if (latest > repoRelease()) {
    throw new Error(
      `Atlas has release ${latest}, newer than content/ (release ${repoRelease()}), maybe from the ` +
        'question editor. Run `npm run content -- pull` first, so publishing does not undo it.',
    );
  }
  const { lessons, documents } = readContentSet(CONTENT_DIR);
  const result = await publishContent({ lessons, documents }, { note: note ?? '', dryRun });
  if (!result.version) {
    console.log(`Nothing to publish: Atlas already matches content/ (release ${result.current}).`);
    return;
  }
  const count = result.entries.length + result.documents.length;
  const label = dryRun ? 'Would publish release' : 'Release';
  console.log(`${label} ${result.version} (${plural(count, 'file')}):`);
  printChanges(result);
  if (dryRun) return;
  writeReleaseFile(result.version);
  console.log(`✔ Release ${result.version} published. Phones get it the next time the game opens.`);
}

async function pull({ quiet = false } = {}) {
  const releases = await loadReleases();
  if (!releases.length) throw new Error('No release in Atlas to pull.');
  const lessons = asData(publishedLessons(releases), 'lesson');
  const documents = asData(publishedDocuments(releases), 'data');
  const written = writeContentSet(CONTENT_DIR, { lessons, documents });
  if (!quiet) for (const file of written.slice(0, 40)) console.log(`  • ${file}`);
  const version = latestVersion(releases);
  writeReleaseFile(version);
  console.log(`✔ content/ matches release ${version} (${plural(written.length, 'file')} written).`);
}

async function rollback({ target, note }) {
  const result = await rollbackTo(target, { note });
  if (!result.version) {
    console.log(`Nothing to roll back: everything already matches release ${target}.`);
    return;
  }
  const count = result.entries.length + result.documents.length;
  console.log(
    `Release ${result.version} brings ${plural(count, 'file')} back to release ${target}:`,
  );
  printChanges(result);
  console.log(`✔ Release ${result.version} published.`);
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
    console.log(fs.readFileSync(__filename, 'utf8').split('\n').slice(3, 15).join('\n'));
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

module.exports = { repoLessons, describeChange, parseArgs, totals };
