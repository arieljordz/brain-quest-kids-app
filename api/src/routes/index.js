'use strict';
const express = require('express');
const { version } = require('../../package.json');
const validate = require('../middleware/validate');
const { createInstallRateLimiter } = require('../middleware/rateLimit');
const progressController = require('../controllers/progressController');
const dashboardController = require('../controllers/dashboardController');
const contentController = require('../controllers/contentController');
const { installParams, lessonResultBody } = require('../validators/progress');
const { contentQuery } = require('../validators/content');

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

  // Questions changed since the phone's release (Phase 6.7a). Nothing about the phone is sent.
  router.get('/content', validate({ query: contentQuery }), contentController.update);

  return router;
}

module.exports = { createApiRouter };
