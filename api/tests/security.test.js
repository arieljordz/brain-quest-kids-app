'use strict';
const request = require('supertest');
const { createApp } = require('../src/app');
const { testConfig } = require('./helpers/testConfig');

describe('security middleware', () => {
  it('sets security headers and hides the framework', async () => {
    const res = await request(createApp(testConfig())).get('/api/v1');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('allows no browser origins by default', async () => {
    const res = await request(createApp(testConfig()))
      .get('/api/v1')
      .set('Origin', 'https://evil.example');
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('allows configured browser origins', async () => {
    const app = createApp(
      testConfig({ CORS_ORIGINS: 'http://localhost:8081, http://localhost:19006' }),
    );
    const res = await request(app).get('/api/v1').set('Origin', 'http://localhost:8081');
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:8081');
  });

  it('rate limits /api/v1 with a standard 429 RATE_LIMITED error', async () => {
    const app = createApp(testConfig({ RATE_LIMIT_MAX: '2' }));
    await request(app).get('/api/v1').expect(200);
    await request(app).get('/api/v1').expect(200);
    const res = await request(app).get('/api/v1');
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('RATE_LIMITED');
    expect(res.headers['ratelimit-policy'] ?? res.headers['ratelimit']).toBeDefined();
  });

  it('does not rate limit the health check', async () => {
    const app = createApp(testConfig({ RATE_LIMIT_MAX: '1' }));
    for (let i = 0; i < 3; i++) {
      const res = await request(app).get('/health');
      expect(res.status).not.toBe(429);
    }
  });
});
