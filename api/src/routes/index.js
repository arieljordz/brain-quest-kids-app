'use strict';
const express = require('express');
const { version } = require('../../package.json');
const validate = require('../middleware/validate');
const { createAuthRateLimiters } = require('../middleware/rateLimit');
const { createAuthController } = require('../controllers/authController');
const { registerBody, loginBody, refreshBody, logoutBody } = require('../validators/auth');

/**
 * Everything under /api/v1 (SRS §7.2).
 * Shared services come from app.js: { config, auth, requireAuth }.
 */
function createApiRouter({ config, auth, requireAuth }) {
  const router = express.Router();
  const authLimits = createAuthRateLimiters({ max: config.authRateLimitMax });
  const authController = createAuthController(auth);

  router.get('/', (req, res) => {
    res.json({ name: 'BrainQuest Kids API', version });
  });

  // Auth (Phase 1.3)
  router.post(
    '/auth/register',
    authLimits,
    validate({ body: registerBody }),
    authController.register,
  );
  router.post('/auth/login', authLimits, validate({ body: loginBody }), authController.login);
  router.post('/auth/refresh', validate({ body: refreshBody }), authController.refresh);
  router.post('/auth/logout', requireAuth, validate({ body: logoutBody }), authController.logout);
  router.get('/me', requireAuth, authController.me);

  return router;
}

module.exports = { createApiRouter };
