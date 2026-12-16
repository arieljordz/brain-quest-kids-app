'use strict';
/**
 * Read-only game content the API needs, loaded once from the repo's content/ folder.
 */
const path = require('node:path');

const CONTENT_DIR = path.join(__dirname, '..', '..', '..', 'content');

const avatars = require(path.join(CONTENT_DIR, 'global', 'avatars.json'));

/** Valid avatar IDs, e.g. "avatar.fox" (content/global/avatars.json). */
const AVATAR_IDS = avatars.map((a) => a.id);

module.exports = { CONTENT_DIR, AVATAR_IDS };
