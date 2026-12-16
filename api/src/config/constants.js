'use strict';
/**
 * Fixed rules from the SRS that are not per-environment settings.
 */
module.exports = {
  // SRS §8.1
  ACCESS_TOKEN_TTL_SECONDS: 15 * 60,
  REFRESH_TOKEN_TTL_MS: 30 * 24 * 60 * 60 * 1000,
  PASSWORD_MIN: 8,
  PASSWORD_MAX: 128,
  NAME_MAX: 50,

  // The privacy policy / terms version a parent must accept to sign up (SRS §9.2).
  // Bump it when the documents change; the app sends the version it showed.
  CURRENT_CONSENT_VERSION: '2026-12',
};
