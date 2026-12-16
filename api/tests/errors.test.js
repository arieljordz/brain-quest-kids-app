'use strict';
const express = require('express');
const request = require('supertest');
const { createApp } = require('../src/app');
const errorHandler = require('../src/middleware/errorHandler');
const ApiError = require('../src/utils/ApiError');
const { testConfig } = require('./helpers/testConfig');

const app = createApp(testConfig());

describe('standard error responses', () => {
  it('unknown route returns a JSON 404 in the standard shape', async () => {
    const res = await request(app).get('/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.body).toEqual({
      error: { code: 'NOT_FOUND', message: 'No route for GET /does-not-exist' },
    });
  });

  it('unknown route under /api/v1 also returns the standard 404', async () => {
    const res = await request(app).post('/api/v1/nope').send({});
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('invalid JSON body returns 400 VALIDATION_FAILED', async () => {
    const res = await request(app)
      .post('/api/v1')
      .set('Content-Type', 'application/json')
      .send('{"name": "Mia",');
    expect(res.status).toBe(400);
    expect(res.body.error).toEqual({
      code: 'VALIDATION_FAILED',
      message: 'The request body is not valid JSON.',
    });
  });

  it('a body over 100 kB returns 413 PAYLOAD_TOO_LARGE', async () => {
    const res = await request(app)
      .post('/api/v1')
      .send({ big: 'x'.repeat(110 * 1024) });
    expect(res.status).toBe(413);
    expect(res.body.error.code).toBe('PAYLOAD_TOO_LARGE');
  });
});

describe('error handler', () => {
  const errorApp = express();
  errorApp.get('/boom', () => {
    throw new Error('database password is hunter2');
  });
  errorApp.get('/async-boom', async () => {
    throw new Error('async internal detail');
  });
  errorApp.get('/api-error', () => {
    throw ApiError.conflict('That name is taken.', 'NAME_TAKEN');
  });
  errorApp.get('/with-details', () => {
    throw ApiError.badRequest('Bad input.', [{ field: 'grade', issue: 'too big' }]);
  });
  errorApp.get('/cast', () => {
    const err = new Error('Cast to ObjectId failed');
    err.name = 'CastError';
    throw err;
  });
  errorApp.use(errorHandler);

  it('hides internal error messages behind a generic 500', async () => {
    const res = await request(errorApp).get('/boom');
    expect(res.status).toBe(500);
    expect(res.body.error.code).toBe('INTERNAL');
    expect(JSON.stringify(res.body)).not.toContain('hunter2');
  });

  it('catches errors thrown in async handlers (Express 5)', async () => {
    const res = await request(errorApp).get('/async-boom');
    expect(res.status).toBe(500);
    expect(JSON.stringify(res.body)).not.toContain('async internal detail');
  });

  it('passes ApiError status, code and message through', async () => {
    const res = await request(errorApp).get('/api-error');
    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: { code: 'NAME_TAKEN', message: 'That name is taken.' } });
  });

  it('includes details when given', async () => {
    const res = await request(errorApp).get('/with-details');
    expect(res.body.error.details).toEqual([{ field: 'grade', issue: 'too big' }]);
  });

  it('turns malformed IDs into 404 so IDs cannot be probed', async () => {
    const res = await request(errorApp).get('/cast');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});
