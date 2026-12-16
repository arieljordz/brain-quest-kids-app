'use strict';
/**
 * Builds the Express app without starting it, so tests can use it directly with supertest.
 */
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const requestContext = require('./middleware/requestContext');
const { createApiRateLimiter } = require('./middleware/rateLimit');
const { createRequireAuth } = require('./middleware/requireAuth');
const { createTokenService } = require('./services/tokenService');
const { createAuthService } = require('./services/authService');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');
const { getHealth } = require('./controllers/healthController');
const { createApiRouter } = require('./routes');

function createApp(config) {
  const app = express();

  // Shared services, created once per app.
  const tokens = createTokenService(config);
  const auth = createAuthService(config, tokens);
  const requireAuth = createRequireAuth(tokens);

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

  app.use(
    '/api/v1',
    createApiRateLimiter({ max: config.rateLimitMax, tokens }),
    createApiRouter({ config, auth, requireAuth }),
  );

  app.use(notFound);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
