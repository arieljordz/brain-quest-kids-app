'use strict';
const express = require('express');
const { version } = require('../../package.json');

/**
 * Everything under /api/v1. Each feature adds its own router here, e.g.
 *   router.use('/auth', require('./auth'));       // Phase 1.3
 *   router.use('/children', require('./children')); // Phase 1.4
 */
function createApiRouter() {
  const router = express.Router();

  router.get('/', (req, res) => {
    res.json({ name: 'BrainQuest Kids API', version });
  });

  return router;
}

module.exports = { createApiRouter };
