const logger = require('../config/logger');
const { errorResponse } = require('../utils/responseHelper');

const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const code = err.code || 'INTERNAL_ERROR';

  // Log error
  logger.error({
    message: err.message,
    code,
    statusCode,
    stack: err.stack,
    url: req.url,
    method: req.method,
    ip: req.ip,
    userId: req.user?.id,
  });

  // Don't expose internal errors in production
  const message =
    process.env.NODE_ENV === 'production' && statusCode === 500
      ? 'Internal server error'
      : err.message;

  const details =
    process.env.NODE_ENV === 'development'
      ? {
          stack: err.stack,
          ...(err.details && { details: err.details }),
        }
      : err.details;

  return errorResponse(res, message, statusCode, code, details);
};

const notFoundHandler = (req, res) => {
  return errorResponse(res, `Route ${req.originalUrl} not found`, 404, 'NOT_FOUND');
};

module.exports = {
  errorHandler,
  notFoundHandler,
};
