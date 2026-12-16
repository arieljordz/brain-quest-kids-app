'use strict';
/**
 * MongoDB connection via Mongoose.
 */
const mongoose = require('mongoose');
const logger = require('../utils/logger');

mongoose.set('strictQuery', true);

let listenersAdded = false;

/** `options` are extra MongoDB driver options (tests use this; the server passes none). */
async function connectDb(uri, options = {}) {
  if (!listenersAdded) {
    mongoose.connection.on('disconnected', () => logger.warn('db.disconnected'));
    mongoose.connection.on('reconnected', () => logger.info('db.reconnected'));
    mongoose.connection.on('error', (err) => logger.error('db.error', { message: err.message }));
    listenersAdded = true;
  }
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000, ...options });
  } catch (err) {
    // Never include the URI in messages: it contains the database password.
    const wrapped = new Error(
      `Could not connect to MongoDB (${err.name}: ${err.message}).\n` +
        '  Check MONGODB_URI in api/.env, that the database user and password are right,\n' +
        "  and that this computer's IP address is on the Atlas Network Access list.",
    );
    wrapped.code = 'DB_CONNECT_FAILED';
    throw wrapped;
  }
  logger.info('db.connected', { database: mongoose.connection.name });
  return mongoose.connection;
}

async function disconnectDb() {
  await mongoose.disconnect();
}

/** "connected", "connecting", "disconnected" or "disconnecting". */
function dbState() {
  return mongoose.STATES[mongoose.connection.readyState] ?? 'unknown';
}

module.exports = { connectDb, disconnectDb, dbState };
