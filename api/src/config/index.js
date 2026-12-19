'use strict';
/**
 * Reads and checks configuration from environment variables (api/.env in development).
 * Fails fast with a clear message if something required is missing or invalid.
 */
const path = require('node:path');
const { z } = require('zod');

require('dotenv').config({
  path: path.join(__dirname, '..', '..', '.env'),
  quiet: true,
});

const buildSchema = (isTest) =>
  z.object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    // 0.0.0.0 = reachable from a phone on the same Wi-Fi. Use 127.0.0.1 to keep it on this computer only.
    HOST: z.string().default('0.0.0.0'),
    // Tests start their own in-memory database, so this is only required outside tests.
    MONGODB_URI: isTest
      ? z.string().optional()
      : z
          .string({
            error: 'MONGODB_URI is missing. Add your MongoDB Atlas connection string to api/.env.',
          })
          .regex(
            /^mongodb(\+srv)?:\/\//,
            'MONGODB_URI must start with mongodb:// or mongodb+srv://',
          ),
    // Comma-separated browser origins allowed to call the API (the phone app doesn't need this).
    CORS_ORIGINS: z.string().default(''),
    // Number of proxies in front of the API (1 on Render). Needed for correct client IPs in rate limiting.
    TRUST_PROXY: z.coerce.number().int().min(0).default(0),
    // Requests per 15 minutes per network (IP address), for the general rate limit.
    RATE_LIMIT_MAX: z.coerce.number().int().min(1).default(300),
    // Lesson results per 15 minutes per install.
    INSTALL_RATE_LIMIT_MAX: z.coerce.number().int().min(1).default(60),
    // The owner's dashboard password (Phase 6.0b). Unset = no dashboard.
    DASHBOARD_PASSWORD: z
      .union([
        z.literal('').transform(() => undefined),
        z.string().min(12, 'DASHBOARD_PASSWORD must be at least 12 characters.'),
      ])
      .optional(),
    // Wrong dashboard passwords per 15 minutes per network.
    DASHBOARD_RATE_LIMIT_MAX: z.coerce.number().int().min(1).default(10),
  });

function loadConfig(env = process.env) {
  const result = buildSchema(env.NODE_ENV === 'test').safeParse(env);
  if (!result.success) {
    const lines = result.error.issues.map((i) => {
      const key = i.path.join('.') || 'config';
      return `  - ${i.message.startsWith(key) ? i.message : `${key}: ${i.message}`}`;
    });
    const err = new Error(`Invalid configuration in api/.env:\n${lines.join('\n')}`);
    err.code = 'CONFIG_INVALID';
    throw err;
  }
  const c = result.data;
  return {
    env: c.NODE_ENV,
    isProduction: c.NODE_ENV === 'production',
    isTest: c.NODE_ENV === 'test',
    port: c.PORT,
    host: c.HOST,
    mongodbUri: c.MONGODB_URI,
    corsOrigins: c.CORS_ORIGINS.split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    trustProxy: c.TRUST_PROXY,
    rateLimitMax: c.RATE_LIMIT_MAX,
    installRateLimitMax: c.INSTALL_RATE_LIMIT_MAX,
    dashboardPassword: c.DASHBOARD_PASSWORD,
    dashboardRateLimitMax: c.DASHBOARD_RATE_LIMIT_MAX,
  };
}

module.exports = { loadConfig };
