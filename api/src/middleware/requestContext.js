'use strict';
const { randomUUID } = require('node:crypto');
const logger = require('../utils/logger');

/**
 * Gives every request an ID (returned in the X-Request-Id header, so a bug report can be
 * matched to a log line) and logs one line when the response finishes.
 * Logs method, route path, status and duration only: never bodies, query strings or headers.
 * Install IDs in the path are masked, so logs can't follow one phone.
 */
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;

function requestContext(req, res, next) {
  const start = process.hrtime.bigint();
  req.id = randomUUID();
  res.setHeader('X-Request-Id', req.id);

  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    logger.info('http.request', {
      requestId: req.id,
      method: req.method,
      // Full path without the query string (req.path loses the /api/v1 prefix inside routers).
      path: req.originalUrl.split('?')[0].replace(UUID, ':id'),
      status: res.statusCode,
      durationMs: Math.round(ms),
    });
  });
  next();
}

module.exports = requestContext;
