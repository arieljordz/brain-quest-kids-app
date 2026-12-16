'use strict';
const { loadConfig } = require('../src/config');

const VALID = {
  NODE_ENV: 'production',
  MONGODB_URI: 'mongodb+srv://user:pass@cluster0.example.mongodb.net/brainquest',
  JWT_SECRET: 'x'.repeat(40),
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

  it('requires a long JWT_SECRET outside tests', () => {
    expect(() => loadConfig({ ...VALID, JWT_SECRET: 'short' })).toThrow(/at least 32 characters/);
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

  it('needs no database or secret settings in tests', () => {
    const c = loadConfig({ NODE_ENV: 'test' });
    expect(c.isTest).toBe(true);
    expect(c.jwtSecret.length).toBeGreaterThanOrEqual(32);
  });
});
