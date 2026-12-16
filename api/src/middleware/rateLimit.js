'use strict';
const { rateLimit, ipKeyGenerator } = require('express-rate-limit');
const ApiError = require('../utils/ApiError');

const FIFTEEN_MINUTES = 15 * 60 * 1000;

/**
 * Creates a rate limiter that answers in the standard error shape (429 RATE_LIMITED).
 * Each limiter keeps its own in-memory counts (fine for one server; see phase 1.3 notes).
 */
function createRateLimiter({ windowMs = FIFTEEN_MINUTES, max, keyGenerator, skip }) {
  return rateLimit({
    windowMs,
    limit: max,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    ...(keyGenerator && { keyGenerator }),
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

/**
 * General API limit (SRS §8.1: 300 / 15 min per token). Requests with a valid access token are
 * counted per parent, everything else per IP, so made-up tokens can't dodge the limit.
 */
function createApiRateLimiter({ max, tokens }) {
  return createRateLimiter({
    max,
    keyGenerator: (req) => {
      const match = /^Bearer (\S+)$/i.exec(req.get('authorization') ?? '');
      if (match) {
        try {
          return `parent:${tokens.verifyAccessToken(match[1])}`;
        } catch {
          // invalid or expired: fall back to the IP
        }
      }
      return `ip:${ipKey(req)}`;
    },
  });
}

/** Sign-up and login limits (SRS §8.1: 10 / 15 min per IP and per email). */
function createAuthRateLimiters({ max }) {
  const emailOf = (req) =>
    typeof req.body?.email === 'string' ? req.body.email.toLowerCase().trim() : '';
  return [
    createRateLimiter({ max, keyGenerator: ipKey }),
    createRateLimiter({
      max,
      keyGenerator: (req) => `email:${emailOf(req)}`,
      skip: (req) => !emailOf(req),
    }),
  ];
}

module.exports = { createRateLimiter, createApiRateLimiter, createAuthRateLimiters };
