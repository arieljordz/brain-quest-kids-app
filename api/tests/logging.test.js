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

  it('logs one line per request without body, query string or headers', async () => {
    await request(app)
      .post('/api/v1/children?email=parent@example.com')
      .set('Authorization', 'Bearer secret-token-123')
      .send({ displayName: 'Mia', password: 'hunter2' });

    const lines = logSpy.mock.calls.map((args) => JSON.parse(args[0]));
    const entry = lines.find((l) => l.event === 'http.request');
    expect(entry).toMatchObject({ method: 'POST', path: '/api/v1/children', status: 401 });
    expect(Object.keys(entry).sort()).toEqual(
      ['durationMs', 'event', 'level', 'method', 'path', 'requestId', 'status', 'time'].sort(),
    );

    const all = JSON.stringify(lines);
    for (const secret of ['Mia', 'hunter2', 'parent@example.com', 'secret-token-123']) {
      expect(all).not.toContain(secret);
    }
  });

  it('logs the full path for routes inside /api/v1', async () => {
    await request(app).post('/api/v1/auth/login').send({ email: 'a@example.com' }); // fails validation at once (no database here)
    const lines = logSpy.mock.calls.map((args) => JSON.parse(args[0]));
    const entry = lines.find((l) => l.event === 'http.request');
    expect(entry.path).toBe('/api/v1/auth/login');
    expect(JSON.stringify(lines)).not.toContain('a@example.com');
  });
});
