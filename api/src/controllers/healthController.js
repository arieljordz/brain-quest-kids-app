'use strict';
const { dbState } = require('../config/db');
const { version } = require('../../package.json');

/**
 * GET /health: is the API up, and can it reach the database?
 * 200 when the database is connected, 503 otherwise, so hosting health checks (Render) notice.
 */
function getHealth(req, res) {
  const db = dbState();
  const ok = db === 'connected';
  res.status(ok ? 200 : 503).json({
    status: ok ? 'ok' : 'degraded',
    db,
    version,
    uptimeSeconds: Math.round(process.uptime()),
  });
}

module.exports = { getHealth };
