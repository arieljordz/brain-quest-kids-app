'use strict';
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');

/**
 * Turns every error into the standard JSON shape (SRS §7.1):
 *   { "error": { "code": "...", "message": "...", "details": [...] } }
 * Unexpected errors become a generic 500 so internals never leak to clients.
 */
// Express recognises error handlers by their 4 arguments, so `next` must stay even though it's unused.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let apiError;

  if (err instanceof ApiError) {
    apiError = err;
  } else if (err.type === 'entity.parse.failed') {
    apiError = ApiError.badRequest('The request body is not valid JSON.');
  } else if (err.type === 'entity.too.large') {
    apiError = new ApiError(413, 'PAYLOAD_TOO_LARGE', 'The request is too large.');
  } else if (err.name === 'CastError') {
    // e.g. a malformed ObjectId in the URL: treat as "not found" so IDs can't be probed (SRS §7.1).
    apiError = ApiError.notFound();
  } else {
    apiError = new ApiError(500, 'INTERNAL', 'Something went wrong on our side. Please try again.');
    logger.error('http.unhandled_error', {
      requestId: req.id,
      method: req.method,
      path: req.path,
      error: err.name,
      message: err.message,
      stack: err.stack,
    });
  }

  const body = { error: { code: apiError.code, message: apiError.message } };
  if (apiError.details !== undefined) body.error.details = apiError.details;
  res.status(apiError.status).json(body);
}

module.exports = errorHandler;
