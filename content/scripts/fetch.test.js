'use strict';
// Tests for the build-time content download (Phase 6.7c), using the committed test sample.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { apiUrl, contentFrom } = require('./fetch');
const { readContentSet } = require('./contentSet');

const sample = readContentSet(path.join(__dirname, '..', 'sample'));

/** The API's answer to GET /content?format=2&since=0 for the sample. */
const answer = () => ({
  release: 5,
  lessons: [...sample.lessons.values()],
  documents: Object.fromEntries(sample.documents),
});

test('the API address comes from --api, then the environment', () => {
  assert.equal(apiUrl(['--api', 'https://a.example/api/v1'], {}), 'https://a.example/api/v1');
  assert.equal(apiUrl([], { EXPO_PUBLIC_API_URL: 'https://b.example/api/v1' }), 'https://b.example/api/v1');
});

test('a full answer becomes the content set', () => {
  const { release, lessons, documents } = contentFrom(answer());
  assert.equal(release, 5);
  assert.equal(lessons.size, sample.lessons.size);
  assert.equal(documents.size, 13);
  assert.deepEqual(documents.get('world:numeria'), sample.documents.get('world:numeria'));
});

test('a build never ships without content', () => {
  assert.throws(() => contentFrom({ release: 0, lessons: [], documents: {} }), /no published content/);
  assert.throws(() => contentFrom(null), /no published content/);

  const noBadges = answer();
  delete noBadges.documents.achievements;
  assert.throws(() => contentFrom(noBadges), /missing achievements/);

  const noWorld = answer();
  delete noWorld.documents['world:letterwood'];
  assert.throws(() => contentFrom(noWorld), /missing world:letterwood/);

  const noLesson = answer();
  noLesson.lessons = noLesson.lessons.filter((l) => l.id !== 'numeria.l03');
  assert.throws(() => contentFrom(noLesson), /missing numeria\.l03/);
});
