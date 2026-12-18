'use strict';
const express = require('express');
const { version } = require('../../package.json');
const validate = require('../middleware/validate');
const { createAuthRateLimiters } = require('../middleware/rateLimit');
const { createAuthController } = require('../controllers/authController');
const {
  registerBody,
  loginBody,
  refreshBody,
  logoutBody,
  updateMeBody,
  changePasswordBody,
} = require('../validators/auth');
const childController = require('../controllers/childController');
const { createChildBody, updateChildBody } = require('../validators/children');
const progressController = require('../controllers/progressController');
const { lessonResultBody, reportQuery } = require('../validators/progress');
const shopController = require('../controllers/shopController');
const { purchaseBody, equippedBody } = require('../validators/shop');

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
  // Account settings (Phase 4.4). Changing the password is rate-limited like logging in.
  router.patch('/me', requireAuth, validate({ body: updateMeBody }), authController.updateMe);
  router.post(
    '/me/password',
    authLimits,
    requireAuth,
    validate({ body: changePasswordBody }),
    authController.changePassword,
  );

  // Child profiles (Phase 1.4). Every route is limited to the parent's own children.
  router.get('/children', requireAuth, childController.list);
  router.post(
    '/children',
    requireAuth,
    validate({ body: createChildBody }),
    childController.create,
  );
  router.patch(
    '/children/:id',
    requireAuth,
    validate({ body: updateChildBody }),
    childController.update,
  );
  router.delete('/children/:id', requireAuth, childController.remove);

  // Progress (Phase 3.4): restore a child, and add a finished lesson.
  router.get('/children/:id/progress', requireAuth, progressController.get);
  // Parent report (Phase 4.4).
  router.get(
    '/children/:id/report',
    requireAuth,
    validate({ query: reportQuery }),
    progressController.report,
  );
  router.post(
    '/children/:id/lesson-results',
    requireAuth,
    validate({ body: lessonResultBody }),
    progressController.addLessonResult,
  );

  // Shop and wardrobe (Phase 4.2).
  router.post(
    '/children/:id/purchases',
    requireAuth,
    validate({ body: purchaseBody }),
    shopController.buy,
  );
  router.put(
    '/children/:id/equipped',
    requireAuth,
    validate({ body: equippedBody }),
    shopController.setEquipped,
  );

  return router;
}

module.exports = { createApiRouter };
