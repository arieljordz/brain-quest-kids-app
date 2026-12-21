#!/usr/bin/env node
'use strict';
/**
 * Downloads the game content from the API into content/ (Phase 6.7c), the copy the app is built
 * with: every lesson, world, quest list, badge, skill and avatar, and the release they match. The
 * content lives in MongoDB Atlas; git ignores these files.
 *
 *   npm run content:fetch                    from EXPO_PUBLIC_API_URL (env, or app/.env)
 *   node content/scripts/fetch.js --soft     keeps the last download if the API can't be reached
 *   node content/scripts/fetch.js --api https://…/api/v1
 *
 * The app runs it before `npm start` (--soft, so you can work offline) and Expo's build servers
 * run it before every build (eas-build-post-install, strict: a build never ships without content).
 * It downloads from the API, never from the database: no password is needed or kept here. Only
 * Node's own modules are used, since Expo's servers install app/'s packages only.
 */
const fs = require('node:fs');
const path = require('node:path');
const { allLessonIds } = require('../../shared/paths');
const { readContentSet, writeContentSet, writeReleaseFile } = require('./contentSet');

const CONTENT_DIR = path.join(__dirname, '..');
const FORMAT = 2;
const TIMEOUT_MS = 90 * 1000; // Render's free tier can take a minute to wake up

/** The API address: --api, then EXPO_PUBLIC_API_URL, then app/.env. */
function apiUrl(argv, env = process.env) {
  const at = argv.indexOf('--api');
  if (at !== -1 && argv[at + 1]) return argv[at + 1];
  if (env.EXPO_PUBLIC_API_URL) return env.EXPO_PUBLIC_API_URL;
  const envFile = path.join(__dirname, '..', '..', 'app', '.env');
  if (fs.existsSync(envFile)) {
    const line = fs
      .readFileSync(envFile, 'utf8')
      .split(/\r?\n/)
      .find((l) => l.startsWith('EXPO_PUBLIC_API_URL='));
    if (line) return line.slice('EXPO_PUBLIC_API_URL='.length).trim();
  }
  return null;
}

async function download(base) {
  const url = `${base.replace(/\/+$/, '')}/content?format=${FORMAT}&since=0`;
  for (let attempt = 1; ; attempt += 1) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
      if (!res.ok) throw new Error(`the API answered ${res.status}`);
      return await res.json();
    } catch (err) {
      if (attempt >= 2) throw err;
      console.log(`  The API did not answer (${err.message}); trying once more…`);
    }
  }
}

/** Turns the answer into a content set and checks nothing the app needs is missing. */
function contentFrom(answer) {
  const { manifest } = readContentSet(CONTENT_DIR);
  if (!Number.isInteger(answer?.release) || answer.release < 1) {
    throw new Error('the API has no published content yet (release 0).');
  }
  const documents = new Map(Object.entries(answer.documents ?? {}));
  const lessons = new Map((answer.lessons ?? []).map((l) => [l.id, l]));
  const missing = [];
  for (const key of ['achievements', 'skills', 'avatars']) {
    if (!documents.has(key)) missing.push(key);
  }
  for (const worldId of manifest.worlds) {
    const world = documents.get(`world:${worldId}`);
    if (!world) {
      missing.push(`world:${worldId}`);
      continue;
    }
    if (!documents.has(`quests:${worldId}`)) missing.push(`quests:${worldId}`);
    for (const id of allLessonIds(world)) if (!lessons.has(id)) missing.push(id);
  }
  if (missing.length) {
    throw new Error(
      `the API's content is missing ${missing.slice(0, 5).join(', ')}` +
        `${missing.length > 5 ? ` and ${missing.length - 5} more` : ''}.`,
    );
  }
  return { release: answer.release, lessons, documents };
}

/** Runs the full content checks when their package is installed (not on Expo's servers). */
function validateIfPossible() {
  try {
    require.resolve('ajv/dist/2020');
  } catch {
    return;
  }
  const { validateContent } = require('./validate');
  const { errors } = validateContent(CONTENT_DIR);
  if (errors.length) {
    const first = errors[0];
    throw new Error(
      `the downloaded content has ${errors.length} error(s), e.g. ${first.file} ${first.where ?? ''}: ${first.message}`,
    );
  }
}

async function main() {
  const argv = process.argv.slice(2);
  const soft = argv.includes('--soft');
  const base = apiUrl(argv);
  try {
    if (!base) throw new Error('no API address: set EXPO_PUBLIC_API_URL in app/.env.');
    const host = new URL(base).host;
    console.log(`Downloading the game content from ${host}…`);
    const { release, lessons, documents } = contentFrom(await download(base));
    const written = writeContentSet(CONTENT_DIR, { lessons, documents });
    writeReleaseFile(CONTENT_DIR, release);
    const { buildIndex, OUTPUT } = require('./build-index');
    fs.mkdirSync(path.dirname(OUTPUT), { recursive: true });
    fs.writeFileSync(OUTPUT, buildIndex());
    validateIfPossible();
    console.log(
      `✔ Content release ${release}: ${lessons.size} lessons, ${documents.size} other files ` +
        `(${written.length} changed).`,
    );
  } catch (err) {
    const { buildIndex, OUTPUT } = require('./build-index');
    const haveCopy =
      fs.existsSync(path.join(CONTENT_DIR, 'release.json')) && fs.existsSync(OUTPUT);
    if (soft && haveCopy) {
      // Keep the copy the index was built from (a failed download wrote nothing that counts).
      fs.writeFileSync(OUTPUT, buildIndex());
      console.warn(`! Could not download the content (${err.message}). Using the last download.`);
      return;
    }
    console.error(`✖ Could not download the content: ${err.message}`);
    process.exitCode = 1;
  }
}

module.exports = { apiUrl, contentFrom };

if (require.main === module) main();
