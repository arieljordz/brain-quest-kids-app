'use strict';
/**
 * Access tokens (JWT, 15 min) and refresh tokens (random, 30 days, rotated). SRS §8.1.
 */
const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');
const RefreshToken = require('../models/RefreshToken');
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');
const { ACCESS_TOKEN_TTL_SECONDS, REFRESH_TOKEN_TTL_MS } = require('../config/constants');

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

function createTokenService(config) {
  const secret = config.jwtSecret;

  function signAccessToken(parentId) {
    return jwt.sign({}, secret, {
      algorithm: 'HS256',
      subject: parentId.toString(),
      expiresIn: ACCESS_TOKEN_TTL_SECONDS,
    });
  }

  /** Returns the parent ID, or throws 401 TOKEN_EXPIRED / UNAUTHENTICATED. */
  function verifyAccessToken(token) {
    try {
      const payload = jwt.verify(token, secret, { algorithms: ['HS256'] });
      if (typeof payload.sub !== 'string') throw new Error('no subject');
      return payload.sub;
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        throw new ApiError(401, 'TOKEN_EXPIRED', 'Your session expired. Please refresh it.');
      }
      throw ApiError.unauthenticated();
    }
  }

  async function issueRefreshToken(parentId) {
    const token = crypto.randomBytes(32).toString('base64url'); // 256 bits
    const doc = await RefreshToken.create({
      parentId,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
    });
    return { token, id: doc._id };
  }

  async function issueTokens(parentId) {
    const refresh = await issueRefreshToken(parentId);
    return { accessToken: signAccessToken(parentId), refreshToken: refresh.token };
  }

  /**
   * Swaps a refresh token for a new pair. Reusing an already-rotated token means it may have been
   * stolen, so every session of that parent is revoked (SRS §8.1).
   */
  async function rotate(refreshToken) {
    const tokenHash = hashToken(refreshToken);
    const now = new Date();

    // Atomically claim the token so two simultaneous refreshes can't both succeed.
    const claimed = await RefreshToken.findOneAndUpdate(
      { tokenHash, revokedAt: null, expiresAt: { $gt: now } },
      { $set: { revokedAt: now } },
      { new: true },
    );

    if (!claimed) {
      const existing = await RefreshToken.findOne({ tokenHash });
      // Only a token that was *rotated* (has a replacement) signals theft. A logged-out token,
      // or one claimed a moment ago by a simultaneous refresh, is simply rejected.
      if (existing?.replacedBy) {
        await revokeAllForParent(existing.parentId);
        logger.warn('auth.refresh_token_reused', { parentId: existing.parentId.toString() });
      }
      throw ApiError.unauthenticated('Your session has ended. Please log in again.');
    }

    const next = await issueRefreshToken(claimed.parentId);
    claimed.replacedBy = next.id;
    await claimed.save();
    return {
      parentId: claimed.parentId,
      accessToken: signAccessToken(claimed.parentId),
      refreshToken: next.token,
    };
  }

  /** Revokes one refresh token if it belongs to this parent. Unknown tokens are ignored. */
  async function revoke(refreshToken, parentId) {
    await RefreshToken.updateOne(
      { tokenHash: hashToken(refreshToken), parentId, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
  }

  async function revokeAllForParent(parentId) {
    await RefreshToken.updateMany(
      { parentId, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
  }

  return { signAccessToken, verifyAccessToken, issueTokens, rotate, revoke, revokeAllForParent };
}

module.exports = { createTokenService, hashToken };
