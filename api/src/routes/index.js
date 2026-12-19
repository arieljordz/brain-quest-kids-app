'use strict';
const express = require('express');
const { version } = require('../../package.json');
const validate = require('../middleware/validate');
const { createInstallRateLimiter } = require('../middleware/rateLimit');
const progressController = require('../controllers/progressController');
const dashboardController = require('../controllers/dashboardController');
const { installParams, lessonResultBody } = require('../validators/progress');

/**
 * Everything under /api/v1 (SRS §7). The shared config comes from app.js.
 */
function createApiRouter({ config }) {
  const router = express.Router();

  router.get('/', (req, res) => {
    res.json({ name: 'BrainQuest Kids API', version });
  });

  // Anonymous play results (Phase 6.0a): one finished lesson from one install.
  router.post(
    '/installs/:installId/lesson-results',
    createInstallRateLimiter({ max: config.installRateLimitMax }),
    validate({ params: installParams, body: lessonResultBody }),
    progressController.addLessonResult,
  );

  // Group numbers the game shows (Phase 6.0b): counts from 10 installs, nothing per install.
  router.get('/stats', dashboardController.groupNumbers);

  return router;
}

module.exports = { createApiRouter };
