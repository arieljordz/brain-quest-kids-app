'use strict';
const { z } = require('zod');
const { AVATAR_IDS } = require('../config/content');

// First name or nickname only (SRS §5.3, §9.1): letters (any language), spaces, hyphens,
// apostrophes and dots. No digits or @, so phone numbers and emails can't be entered by mistake.
const NAME_RE = /^\p{L}[\p{L}\p{M} '’.-]*$/u;

const displayName = z
  .string({ error: 'Enter a name.' })
  .trim()
  .min(1, 'Enter a name.')
  .max(20, 'Use at most 20 characters.')
  .regex(NAME_RE, 'Use letters only: a first name or a nickname.');

const avatarId = z.enum(AVATAR_IDS, { error: 'Pick one of the avatars.' });

const grade = z
  .number({ error: 'Pick a grade from 1 to 6.' })
  .int('Pick a grade from 1 to 6.')
  .min(1, 'Pick a grade from 1 to 6.')
  .max(6, 'Pick a grade from 1 to 6.');

const createChildBody = z.object({ displayName, avatarId, grade }).strict();

const updateChildBody = z
  .object({
    displayName: displayName.optional(),
    avatarId: avatarId.optional(),
    grade: grade.optional(),
  })
  .strict()
  .refine((b) => Object.keys(b).length > 0, 'Change at least one field.');

module.exports = { createChildBody, updateChildBody, MAX_CHILDREN: 5 };
