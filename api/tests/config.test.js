'use strict';
const { loadConfig } = require('../src/config');

const VALID = {
  NODE_ENV: 'production',
  MONGODB_URI: 'mongodb+srv://user:pass@cluster0.example.mongodb.net/brainquest',
};

describe('loadConfig', () => {
  it('uses safe defaults', () => {
    const c = loadConfig(VALID);
    expect(c).toMatchObject({ port: 4000, host: '0.0.0.0', corsOrigins: [], trustProxy: 0 });
    expect(c.isProduction).toBe(true);
  });

  it('splits CORS_ORIGINS and parses numbers', () => {
    const c = loadConfig({ ...VALID, CORS_ORIGINS: 'http://a.test, http://b.test', PORT: '5000' });
    expect(c.corsOrigins).toEqual(['http://a.test', 'http://b.test']);
    expect(c.port).toBe(5000);
  });

  it('explains a missing MONGODB_URI outside tests', () => {
    const { MONGODB_URI, ...env } = VALID;
    expect(MONGODB_URI).toBeDefined();
    expect(() => loadConfig(env)).toThrow(/MONGODB_URI is missing/);
  });

  it('rejects a MONGODB_URI that is not a MongoDB URL', () => {
    expect(() => loadConfig({ ...VALID, MONGODB_URI: 'http://example.com' })).toThrow(
      /must start with mongodb/,
    );
  });

  it('has per-network and per-install limits for lesson results', () => {
    expect(loadConfig(VALID)).toMatchObject({ rateLimitMax: 300, installRateLimitMax: 60 });
  });

  it('never puts the connection string in error messages', () => {
    try {
      loadConfig({ ...VALID, PORT: 'not-a-port' });
      throw new Error('expected loadConfig to throw');
    } catch (e) {
      expect(e.message).toMatch(/PORT/);
      expect(e.message).not.toContain('user:pass');
    }
  });

  it('has no dashboard without a password, and refuses a short one', () => {
    expect(loadConfig(VALID).dashboardPassword).toBeUndefined();
    expect(loadConfig({ ...VALID, DASHBOARD_PASSWORD: '' }).dashboardPassword).toBeUndefined();
    expect(() => loadConfig({ ...VALID, DASHBOARD_PASSWORD: 'short-one' })).toThrow(
      /12 characters/,
    );
    expect(loadConfig({ ...VALID, DASHBOARD_PASSWORD: 'a-long-enough-one' })).toMatchObject({
      dashboardPassword: 'a-long-enough-one',
      dashboardRateLimitMax: 10,
    });
  });

  it('never puts the dashboard password in error messages', () => {
    expect(() => loadConfig({ ...VALID, DASHBOARD_PASSWORD: 'tiny-pw' })).toThrow(
      expect.objectContaining({ message: expect.not.stringContaining('tiny-pw') }),
    );
  });

  it('needs no database in tests', () => {
    const c = loadConfig({ NODE_ENV: 'test' });
    expect(c.isTest).toBe(true);
    expect(c.mongodbUri).toBeUndefined();
  });
});
