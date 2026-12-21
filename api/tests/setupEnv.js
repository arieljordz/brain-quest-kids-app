'use strict';
// Runs before each test file.
process.env.NODE_ENV = 'test';
// The committed test copy of the content (Phase 6.7c): the real content is a download.
process.env.CONTENT_DIR = require('node:path').join(__dirname, '..', '..', 'content', 'sample');
