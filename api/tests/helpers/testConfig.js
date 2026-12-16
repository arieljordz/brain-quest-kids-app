'use strict';
const { loadConfig } = require('../../src/config');

/** Test config with optional overrides, e.g. testConfig({ RATE_LIMIT_MAX: '2' }). */
function testConfig(overrides = {}) {
  return loadConfig({ NODE_ENV: 'test', ...overrides });
}

module.exports = { testConfig };
