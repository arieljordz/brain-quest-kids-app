'use strict';
const request = require('supertest');
const { createApp } = require('../src/app');
const { disconnectDb } = require('../src/config/db');
const { startTestDb, stopTestDb } = require('./helpers/testDb');
const { testConfig } = require('./helpers/testConfig');

describe('GET /health', () => {
  const app = createApp(testConfig());

  beforeAll(startTestDb);
  afterAll(stopTestDb);

  it('reports ok when the database is connected', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'ok', db: 'connected' });
    expect(typeof res.body.version).toBe('string');
    expect(typeof res.body.uptimeSeconds).toBe('number');
  });

  it('gives every response a request ID', async () => {
    const res = await request(app).get('/health');
    expect(res.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('reports 503 degraded when the database is disconnected', async () => {
    await disconnectDb();
    const res = await request(app).get('/health');
    expect(res.status).toBe(503);
    expect(res.body).toMatchObject({ status: 'degraded', db: 'disconnected' });
  });
});

describe('GET /api/v1', () => {
  it('returns the API name and version', async () => {
    const res = await request(createApp(testConfig())).get('/api/v1');
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('BrainQuest Kids API');
  });
});
