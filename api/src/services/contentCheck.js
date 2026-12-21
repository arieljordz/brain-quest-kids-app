'use strict';
/**
 * Checks content with the same rules as `npm run validate-content` (Phases 6.7b–6.7c): the
 * schemas, the cross-file rules and each world's avoided words. The checker reads a content folder,
 * so this writes the content to a throwaway folder, checks it and deletes it. The schemas and word
 * rules come from the repo. Uses the API's own copy of ajv, since Render installs only api/'s
 * packages.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Ajv = require('ajv/dist/2020');
const { validateContent } = require('../../../content/scripts/validate');
const { writeContentSet } = require('../../../content/scripts/contentSet');

const LESSON_FILE = /\/lessons\/([^/]+)\.json$/;

/**
 * `set`: `{ manifest, lessons, documents }` (content/scripts/contentSet.js), everything as it
 * would be published. Returns `{ errors, warnings }`, each `{ lessonId, file, where, message }`
 * (lessonId null for problems outside a lesson; file relative to the content folder, with "/").
 */
function checkContent(set) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bq-content-check-'));
  const dir = path.join(tmp, 'content');
  try {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(set.manifest));
    writeContentSet(dir, set);
    const { errors, warnings } = validateContent(dir, { Ajv });
    const tidy = (p) => ({
      lessonId: LESSON_FILE.exec(p.file)?.[1] ?? null,
      // The checker names files from the folder above the content folder (content/packs/...).
      file: String(p.file ?? '').replace(/^content\//, ''),
      where: p.where,
      message: p.message,
    });
    return { errors: errors.map(tidy), warnings: warnings.map(tidy) };
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

module.exports = { checkContent };
