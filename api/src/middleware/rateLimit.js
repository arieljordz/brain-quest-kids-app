'use strict';
const { rateLimit } = require('express-rate-limit');
const ApiError = require('../utils/ApiError');

/**
 * Creates a rate limiter that answers in the standard error shape (429 RATE_LIMITED).
 * The general API limit is per client IP for now; Phase 1.3 adds stricter limits on auth routes
 * and per-token limits (SRS §8.1).
 */
function createRateLimiter({ windowMs = 15 * 60 * 1000, max }) {
  return rateLimit({
    windowMs,
    limit: max,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (req, res, next) => {
      next(
        new ApiError(
          429,
          'RATE_LIMITED',
          'Too many requests. Please wait a few minutes and try again.',
        ),
      );
    },
  });
}

module.exports = { createRateLimiter };
