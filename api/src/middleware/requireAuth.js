'use strict';
const ApiError = require('../utils/ApiError');

/**
 * Protects a route: needs `Authorization: Bearer <accessToken>`. Sets `req.parentId`.
 * 401 TOKEN_EXPIRED tells the app to refresh and retry; 401 UNAUTHENTICATED means log in again.
 */
function createRequireAuth(tokens) {
  return function requireAuth(req, res, next) {
    const header = req.get('authorization') ?? '';
    const match = /^Bearer (\S+)$/i.exec(header);
    if (!match) return next(ApiError.unauthenticated());
    req.parentId = tokens.verifyAccessToken(match[1]);
    next();
  };
}

module.exports = { createRequireAuth };
