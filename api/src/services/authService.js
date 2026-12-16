'use strict';
/**
 * Parent sign-up, login, token refresh and logout (SRS §8.1).
 */
const bcrypt = require('bcryptjs');
const Parent = require('../models/Parent');
const ApiError = require('../utils/ApiError');

// Same wording for unknown email and wrong password, so emails can't be discovered.
const LOGIN_FAILED = 'That email and password don’t match. Please try again.';

function createAuthService(config, tokens) {
  // Compared against when the email is unknown, so both cases take the same time.
  const dummyHashPromise = bcrypt.hash('not-a-real-password', config.bcryptCost);

  async function register({ name, email, password, consentVersion }) {
    const passwordHash = await bcrypt.hash(password, config.bcryptCost);
    let parent;
    try {
      parent = await Parent.create({
        name,
        email,
        passwordHash,
        isAdultConfirmed: true,
        consent: { version: consentVersion, acceptedAt: new Date() },
      });
    } catch (err) {
      if (err.code === 11000) {
        throw new ApiError(
          409,
          'CONFLICT',
          'An account with this email already exists. Try logging in.',
          [{ field: 'email', issue: 'already registered' }],
        );
      }
      throw err;
    }
    return { parent: parent.toPublic(), ...(await tokens.issueTokens(parent._id)) };
  }

  async function login({ email, password }) {
    const parent = await Parent.findOne({ email: email.toLowerCase().trim(), deletedAt: null });
    const hash = parent ? parent.passwordHash : await dummyHashPromise;
    const ok = await bcrypt.compare(password, hash);
    if (!parent || !ok) throw new ApiError(401, 'UNAUTHENTICATED', LOGIN_FAILED);
    return { parent: parent.toPublic(), ...(await tokens.issueTokens(parent._id)) };
  }

  async function refresh(refreshToken) {
    const result = await tokens.rotate(refreshToken);
    const parent = await Parent.findOne({ _id: result.parentId, deletedAt: null });
    if (!parent) {
      await tokens.revokeAllForParent(result.parentId);
      throw ApiError.unauthenticated('Your session has ended. Please log in again.');
    }
    return {
      parent: parent.toPublic(),
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
    };
  }

  async function logout(parentId, refreshToken) {
    if (refreshToken) await tokens.revoke(refreshToken, parentId);
  }

  return { register, login, refresh, logout };
}

module.exports = { createAuthService, LOGIN_FAILED };
