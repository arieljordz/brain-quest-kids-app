'use strict';
const ApiError = require('../utils/ApiError');

/**
 * Validates request parts with zod schemas. Use `.strict()` object schemas so unknown fields are
 * rejected (SRS §7.1). Parsed values replace the raw ones, so defaults and coercions apply.
 *
 *   router.post('/installs/:installId/lesson-results', validate({ body: lessonResultBody }), handler);
 *
 * On failure: 400 VALIDATION_FAILED with details like [{ field: "email", issue: "Invalid email address" }].
 */
function validate(schemas) {
  return (req, res, next) => {
    const details = [];
    const parsed = {};

    for (const part of ['params', 'query', 'body']) {
      if (!schemas[part]) continue;
      const result = schemas[part].safeParse(req[part] ?? {});
      if (result.success) {
        parsed[part] = result.data;
      } else {
        for (const issue of result.error.issues) {
          if (issue.code === 'unrecognized_keys') {
            for (const key of issue.keys) {
              details.push({ field: [...issue.path, key].join('.'), issue: 'unknown field' });
            }
          } else {
            details.push({ field: issue.path.join('.') || part, issue: issue.message });
          }
        }
      }
    }

    if (details.length)
      return next(ApiError.badRequest('Some fields are missing or invalid.', details));

    // In Express 5, req.query is a getter, so it is redefined rather than assigned.
    if (parsed.params) req.params = parsed.params;
    if (parsed.body) req.body = parsed.body;
    if (parsed.query) Object.defineProperty(req, 'query', { value: parsed.query, writable: true });
    next();
  };
}

module.exports = validate;
