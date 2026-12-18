'use strict';
/**
 * In-memory MongoDB for tests: each test file gets a fresh, private database.
 * The MongoDB version is pinned in package.json ("config.mongodbMemoryServer.version") to match
 * Atlas (8.0). The first run downloads the binary (about 100 MB, cached afterwards).
 */
const os = require('node:os');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const { connectDb, disconnectDb } = require('../../src/config/db');

let server;

async function startTestDb() {
  // A one-member replica set, because saving lesson results uses transactions (Atlas has them too).
  server = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  // The MongoDB driver loads `os` with a dynamic import(), which Jest can't run without an
  // experimental flag. The driver then omits its client info and MongoDB 8.0 refuses the
  // connection, so hand it `os` directly.
  await connectDb(server.getUri(), { runtimeAdapters: { os } });
}

async function stopTestDb() {
  await disconnectDb();
  if (server) await server.stop();
  server = undefined;
}

module.exports = { startTestDb, stopTestDb };
