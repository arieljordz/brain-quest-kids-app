'use strict';
const ApiError = require('../utils/ApiError');

/** Any route nothing else matched: standard JSON 404. */
function notFound(req, res, next) {
  next(ApiError.notFound(`No route for ${req.method} ${req.path}`));
}

module.exports = notFound;
