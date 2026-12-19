'use strict';
/**
 * An error the API sends back to the client. `code` is a stable string the app can switch on (SRS §7.1).
 *   throw new ApiError(404, 'NOT_FOUND', 'Lesson not found');
 *   throw ApiError.notFound('Lesson not found');
 */
class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    if (details !== undefined) this.details = details;
  }

  static badRequest(message, details) {
    return new ApiError(400, 'VALIDATION_FAILED', message, details);
  }

  static unauthenticated(message = 'Please log in.') {
    return new ApiError(401, 'UNAUTHENTICATED', message);
  }

  static forbidden(message = 'You are not allowed to do that.') {
    return new ApiError(403, 'FORBIDDEN', message);
  }

  static notFound(message = 'Not found.') {
    return new ApiError(404, 'NOT_FOUND', message);
  }

  static conflict(message, code = 'CONFLICT') {
    return new ApiError(409, code, message);
  }
}

module.exports = ApiError;
