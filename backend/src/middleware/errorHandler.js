const ApiError = require('../utils/apiError');
const logger = require('../utils/logger');
const env = require('../config/env');

const normalizeError = (err) => {
  if (err instanceof ApiError) return err;

  if (err.name === 'ValidationError') {
    return new ApiError(400, 'Validation failed', err.errors);
  }

  if (err.name === 'CastError') {
    return new ApiError(400, `Invalid ${err.path}: ${err.value}`);
  }

  if (err.code === 11000) {
    return new ApiError(409, 'Duplicate record', err.keyValue);
  }

  if (err.name === 'JsonWebTokenError') {
    return new ApiError(401, 'Invalid token');
  }

  if (err.name === 'TokenExpiredError') {
    return new ApiError(401, 'Token expired');
  }

  if (err.name === 'MulterError') {
    return new ApiError(400, err.message);
  }

  return new ApiError(err.statusCode || 500, err.message || 'Internal server error');
};

const errorHandler = (err, req, res, next) => {
  const apiError = normalizeError(err);
  const statusCode = apiError.statusCode || 500;

  logger.error(apiError.message, {
    statusCode,
    path: req.originalUrl,
    method: req.method,
    details: apiError.details,
    stack: err.stack,
  });

  res.status(statusCode).json({
    success: false,
    message: apiError.message,
    details: apiError.details,
    stack: env.nodeEnv === 'production' ? undefined : err.stack,
  });
};

module.exports = errorHandler;
