'use strict';
const { randomUUID } = require('node:crypto');
const logger = require('../utils/logger');

/**
 * Gives every request an ID (returned in the X-Request-Id header, so a parent's bug report can be
 * matched to a log line) and logs one line when the response finishes.
 * Logs method, route path, status and duration only: never bodies, query strings or headers.
 */
function requestContext(req, res, next) {
  const start = process.hrtime.bigint();
  req.id = randomUUID();
  res.setHeader('X-Request-Id', req.id);

  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    logger.info('http.request', {
      requestId: req.id,
      method: req.method,
      path: req.path, // req.path excludes the query string
      status: res.statusCode,
      durationMs: Math.round(ms),
    });
  });
  next();
}

module.exports = requestContext;
