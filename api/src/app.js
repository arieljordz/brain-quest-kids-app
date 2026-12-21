'use strict';
/**
 * Builds the Express app without starting it, so tests can use it directly with supertest.
 */
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const requestContext = require('./middleware/requestContext');
const { createApiRateLimiter, createRateLimiter } = require('./middleware/rateLimit');
const dashboardAuth = require('./middleware/dashboardAuth');
const dashboardController = require('./controllers/dashboardController');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');
const { getHealth } = require('./controllers/healthController');
const { createApiRouter } = require('./routes');
const { createEditorRouter } = require('./routes/editor');

function createApp(config) {
  const app = express();

  app.set('trust proxy', config.trustProxy);
  app.set('query parser', 'simple'); // no nested objects from ?a[b]=c

  app.use(requestContext);
  app.use(helmet());
  app.use(
    cors({
      // The phone app sends no Origin header, so CORS only matters for browsers (e.g. the web preview).
      origin: config.corsOrigins.length ? config.corsOrigins : false,
    }),
  );
  app.use(express.json({ limit: '100kb' }));

  app.get('/health', getHealth);

  // The owner's dashboard (Phase 6.0b). Wrong passwords are limited per network.
  app.get(
    '/dashboard',
    createRateLimiter({ max: config.dashboardRateLimitMax, skipSuccessfulRequests: true }),
    dashboardAuth(config.dashboardPassword),
    dashboardController.dashboard,
  );

  // The question editor (Phase 6.7b), only when the dashboard has a password.
  if (config.dashboardPassword) {
    app.use('/dashboard/questions', createEditorRouter({ config }));
  }

  app.use(
    '/api/v1',
    createApiRateLimiter({ max: config.rateLimitMax }),
    createApiRouter({ config }),
  );

  app.use(notFound);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
