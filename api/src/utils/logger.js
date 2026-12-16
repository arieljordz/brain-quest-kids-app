'use strict';
/**
 * Minimal structured logger: one JSON line per event.
 *
 * Privacy rule (SRS §9.2): log IDs, routes, status codes and durations only.
 * NEVER log request bodies, names, emails, passwords, tokens or connection strings.
 */
const LEVELS = { debug: 10, info: 20, warn: 30, error: 40, silent: 100 };

const minLevel =
  LEVELS[process.env.LOG_LEVEL] ?? (process.env.NODE_ENV === 'test' ? LEVELS.silent : LEVELS.info);

function write(level, event, fields = {}) {
  if (LEVELS[level] < minLevel) return;
  const line = JSON.stringify({ time: new Date().toISOString(), level, event, ...fields });
  if (LEVELS[level] >= LEVELS.warn) console.error(line);
  else console.log(line);
}

module.exports = {
  debug: (event, fields) => write('debug', event, fields),
  info: (event, fields) => write('info', event, fields),
  warn: (event, fields) => write('warn', event, fields),
  error: (event, fields) => write('error', event, fields),
};
