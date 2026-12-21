'use strict';
/**
 * Starts the API: load config → connect to MongoDB → listen.
 * Run with `npm run dev` (restarts on file changes) or `npm start`.
 */
const { loadConfig } = require('./config');
const { connectDb, disconnectDb } = require('./config/db');
const { createApp } = require('./app');
const { startCleanupSchedule } = require('./services/cleanupService');
const contentService = require('./services/contentService');
const logger = require('./utils/logger');

async function main() {
  const config = loadConfig();
  await connectDb(config.mongodbUri);
  // The content lives in Atlas (Phase 6.7c): load it before taking requests.
  await contentService.ensureFresh({ force: true });

  // The 12-month clean-up runs now and daily (Phase 6.0b).
  const stopCleanup = startCleanupSchedule();

  const app = createApp(config);
  const server = app.listen(config.port, config.host, () => {
    logger.info('server.listening', { host: config.host, port: config.port, env: config.env });
    if (!config.isProduction) {
      console.log(`\n  BrainQuest API ready: http://localhost:${config.port}/health\n`);
    }
  });

  let shuttingDown = false;
  const shutdown = async (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    stopCleanup();
    logger.info('server.stopping', { signal });
    server.close();
    await disconnectDb();
    process.exit(0);
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err) => {
  // Config and DB errors already carry a readable message; anything else gets its stack.
  console.error(`\n✖ API failed to start.\n${err.code ? err.message : err.stack}\n`);
  process.exit(1);
});
