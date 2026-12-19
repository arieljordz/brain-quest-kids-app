'use strict';
const { rateLimit, ipKeyGenerator } = require('express-rate-limit');
const ApiError = require('../utils/ApiError');

const FIFTEEN_MINUTES = 15 * 60 * 1000;

/**
 * Creates a rate limiter that answers in the standard error shape (429 RATE_LIMITED).
 * Each limiter keeps its own in-memory counts (fine for one server; see phase 1.3 notes).
 */
function createRateLimiter({
  windowMs = FIFTEEN_MINUTES,
  max,
  keyGenerator = (req) => `ip:${ipKeyGenerator(req.ip)}`,
  skip,
  skipSuccessfulRequests = false,
}) {
  return rateLimit({
    windowMs,
    limit: max,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    keyGenerator,
    skipSuccessfulRequests,
    ...(skip && { skip }),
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

const ipKey = (req) => ipKeyGenerator(req.ip);

/** General API limit: requests per 15 minutes per network (IP address). */
function createApiRateLimiter({ max }) {
  return createRateLimiter({ max, keyGenerator: (req) => `ip:${ipKey(req)}` });
}

/**
 * Lesson results per 15 minutes per install, on top of the per-network limit, so one install
 * can't flood the statistics. A real player finishes a lesson every few minutes; a phone back
 * online sends what it saved one at a time and waits when told to.
 */
function createInstallRateLimiter({ max }) {
  return createRateLimiter({
    max,
    keyGenerator: (req) => `install:${String(req.params.installId).slice(0, 64)}`,
  });
}

module.exports = { createRateLimiter, createApiRateLimiter, createInstallRateLimiter };
