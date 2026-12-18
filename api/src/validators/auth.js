'use strict';
const { z } = require('zod');
const {
  CURRENT_CONSENT_VERSION,
  NAME_MAX,
  PASSWORD_MAX,
  PASSWORD_MIN,
} = require('../config/constants');
const { isCommonPassword } = require('../utils/commonPasswords');

const email = z
  .string({ error: 'Enter your email address.' })
  .trim()
  .toLowerCase()
  .max(254, 'That email is too long.')
  .pipe(z.email({ error: 'Enter a valid email address.' }));

const refreshToken = z.string().min(1).max(200);

const name = z
  .string({ error: 'Enter your name.' })
  .trim()
  .min(1, 'Enter your name.')
  .max(NAME_MAX, `Use at most ${NAME_MAX} characters.`);

/** A new password: the same rules at sign-up and when changing it. */
const newPassword = z
  .string({ error: 'Enter a password.' })
  .min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters.`)
  .max(PASSWORD_MAX, `Use at most ${PASSWORD_MAX} characters.`)
  .refine(
    (p) => !isCommonPassword(p),
    'That password is too common. Pick something harder to guess.',
  );

const registerBody = z
  .object({
    name,
    email,
    password: newPassword,
    isAdultConfirmed: z.literal(true, { error: 'Please confirm you are an adult (18 or over).' }),
    consentVersion: z.literal(CURRENT_CONSENT_VERSION, {
      error: 'Please accept the current privacy policy and terms.',
    }),
  })
  .strict();

const loginBody = z
  .object({
    email,
    // No length rules here: any wrong password gets the same "don't match" answer.
    password: z
      .string({ error: 'Enter your password.' })
      .min(1, 'Enter your password.')
      .max(PASSWORD_MAX),
  })
  .strict();

const refreshBody = z.object({ refreshToken }).strict();
const logoutBody = z.object({ refreshToken: refreshToken.optional() }).strict();

/** PATCH /me: the parent's name (the email can't be changed in the MVP). */
const updateMeBody = z.object({ name }).strict();

/** POST /me/password */
const changePasswordBody = z
  .object({
    currentPassword: z
      .string({ error: 'Enter your current password.' })
      .min(1, 'Enter your current password.')
      .max(PASSWORD_MAX),
    newPassword,
  })
  .strict();

module.exports = {
  registerBody,
  loginBody,
  refreshBody,
  logoutBody,
  updateMeBody,
  changePasswordBody,
};
