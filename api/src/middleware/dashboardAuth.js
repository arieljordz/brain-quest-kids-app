'use strict';
const { createHash, timingSafeEqual } = require('node:crypto');

const sha256 = (text) => createHash('sha256').update(text, 'utf8').digest();

/**
 * The owner's password for /dashboard, with the browser's own password box (HTTP Basic, over
 * HTTPS on Render). Any user name; the password is DASHBOARD_PASSWORD. Compared as hashes in
 * constant time. Without a password set, the dashboard doesn't exist (404).
 */
function dashboardAuth(password) {
  const expected = password ? sha256(password) : null;
  return (req, res, next) => {
    if (!expected) return next('route');
    const [scheme, encoded] = String(req.get('authorization') ?? '').split(' ');
    let given = '';
    if (scheme?.toLowerCase() === 'basic' && encoded) {
      const decoded = Buffer.from(encoded, 'base64').toString('utf8');
      given = decoded.slice(decoded.indexOf(':') + 1);
    }
    if (given && timingSafeEqual(sha256(given), expected)) return next();
    res
      .status(401)
      .set('WWW-Authenticate', 'Basic realm="BrainQuest dashboard", charset="UTF-8"')
      .set('Cache-Control', 'no-store')
      .type('text/plain')
      .send('The dashboard needs its password.');
  };
}

module.exports = dashboardAuth;
