'use strict';
const request = require('supertest');

/**
 * Privacy check (SRS §9.2): request logs must contain only method, path, status, duration and IDs.
 * The logger is silent in tests by default, so this file loads it with LOG_LEVEL=info.
 */
describe('request logging', () => {
  let app;
  let logSpy;

  beforeAll(() => {
    process.env.LOG_LEVEL = 'info';
    jest.isolateModules(() => {
      const { createApp } = require('../src/app');
      const { testConfig } = require('./helpers/testConfig');
      app = createApp(testConfig());
    });
  });

  afterAll(() => {
    delete process.env.LOG_LEVEL;
  });

  beforeEach(() => {
    logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => logSpy.mockRestore());

  const INSTALL = '6f1c2b3a-4d5e-4f60-8a7b-9c0d1e2f3a4b';

  it('logs one line per request without body, query string, headers or install ID', async () => {
    await request(app)
      .post(`/api/v1/installs/${INSTALL}/lesson-results?name=Mia`)
      .set('Authorization', 'Bearer secret-token-123')
      .send({ displayName: 'Mia', note: 'hunter2' }); // fails validation at once (no database here)

    const lines = logSpy.mock.calls.map((args) => JSON.parse(args[0]));
    const entry = lines.find((l) => l.event === 'http.request');
    expect(entry).toMatchObject({
      method: 'POST',
      path: '/api/v1/installs/:id/lesson-results',
      status: 400,
    });
    expect(Object.keys(entry).sort()).toEqual(
      ['durationMs', 'event', 'level', 'method', 'path', 'requestId', 'status', 'time'].sort(),
    );

    const all = JSON.stringify(lines);
    for (const secret of ['Mia', 'hunter2', 'secret-token-123', INSTALL]) {
      expect(all).not.toContain(secret);
    }
  });
});
