'use strict';
const express = require('express');
const request = require('supertest');
const { z } = require('zod');
const validate = require('../src/middleware/validate');
const errorHandler = require('../src/middleware/errorHandler');

const app = express();
app.set('query parser', 'simple');
app.use(express.json());
app.post(
  '/examples/:id',
  validate({
    params: z.object({ id: z.string().regex(/^[0-9a-f]{24}$/, 'must be a valid ID') }).strict(),
    query: z.object({ tz: z.string().default('UTC') }).strict(),
    body: z
      .object({
        displayName: z.string().min(1).max(20),
        grade: z.coerce.number().int().min(1).max(6),
      })
      .strict(),
  }),
  (req, res) => res.json({ params: req.params, query: req.query, body: req.body }),
);
app.use(errorHandler);

const ID = '0123456789abcdef01234567';

describe('validate middleware', () => {
  it('passes valid input through, with coercion and defaults applied', async () => {
    const res = await request(app).post(`/examples/${ID}`).send({ displayName: 'Mia', grade: '2' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      params: { id: ID },
      query: { tz: 'UTC' },
      body: { displayName: 'Mia', grade: 2 },
    });
  });

  it('reports every invalid field in details', async () => {
    const res = await request(app).post('/examples/not-an-id').send({ grade: 9 });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_FAILED');
    const fields = res.body.error.details.map((d) => d.field).sort();
    expect(fields).toEqual(['displayName', 'grade', 'id']);
  });

  it('rejects unknown fields by name', async () => {
    const res = await request(app)
      .post(`/examples/${ID}`)
      .send({ displayName: 'Mia', grade: 1, isAdmin: true });
    expect(res.status).toBe(400);
    expect(res.body.error.details).toEqual([{ field: 'isAdmin', issue: 'unknown field' }]);
  });

  it('rejects unknown query parameters', async () => {
    const res = await request(app)
      .post(`/examples/${ID}?debug=1`)
      .send({ displayName: 'Mia', grade: 1 });
    expect(res.status).toBe(400);
    expect(res.body.error.details).toEqual([{ field: 'debug', issue: 'unknown field' }]);
  });
});
