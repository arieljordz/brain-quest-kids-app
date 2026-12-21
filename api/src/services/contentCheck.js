'use strict';
/**
 * Checks lessons with the same rules as `npm run validate-content` (Phase 6.7b): the schemas, the
 * cross-file rules and each world's avoided words. The checker reads a content folder, so this
 * builds a throwaway copy of content/ with the given lessons in place of the repo's, checks it and
 * deletes it. Uses the API's own copy of ajv, since Render installs only api/'s packages.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Ajv = require('ajv/dist/2020');
const { CONTENT_DIR } = require('../config/content');
const { validateContent } = require('../../../content/scripts/validate');

const LESSON_FILE = /\/lessons\/([^/]+)\.json$/;

/**
 * `lessons`: lessonId → lesson, for every lesson (the published ones with any drafts on top).
 * Returns `{ errors, warnings }`, each `{ lessonId, where, message }` (lessonId null for problems
 * outside a lesson).
 */
function checkLessons(lessons) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bq-content-check-'));
  const dir = path.join(tmp, 'content');
  try {
    fs.cpSync(CONTENT_DIR, dir, {
      recursive: true,
      filter: (src) => !/[\\/]lessons[\\/].+\.json$/.test(src),
    });
    for (const [lessonId, lesson] of lessons) {
      const worldId = lessonId.split('.')[0];
      const lessonsDir = path.join(dir, 'packs', worldId, 'lessons');
      fs.mkdirSync(lessonsDir, { recursive: true });
      fs.writeFileSync(path.join(lessonsDir, `${lessonId}.json`), JSON.stringify(lesson));
    }
    const { errors, warnings } = validateContent(dir, { Ajv });
    const tidy = (p) => ({
      lessonId: LESSON_FILE.exec(p.file)?.[1] ?? null,
      where: p.where,
      message: p.message,
    });
    return { errors: errors.map(tidy), warnings: warnings.map(tidy) };
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

module.exports = { checkLessons };
