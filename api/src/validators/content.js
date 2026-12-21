'use strict';
const { z } = require('zod');

/**
 * GET /content (Phase 6.7a): the question format the app understands and the release it has.
 * Nothing else: no install ID, nothing about the child.
 */
const contentQuery = z
  .object({
    format: z.coerce.number().int().min(1).max(100),
    since: z.coerce.number().int().min(0).max(1_000_000).default(0),
  })
  .strict();

module.exports = { contentQuery };
