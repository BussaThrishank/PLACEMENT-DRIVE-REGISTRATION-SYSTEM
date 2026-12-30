const AppError = require('../utils/AppError');
const { env } = require('../config/env');
const { sendError } = require('../utils/apiResponse');
const { logError } = require('../utils/fileLogger');

const notFoundHandler = (req, _res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
};

const normalizeError = (err) => {
  if (err instanceof AppError) {
    return err;
  }

  // Malformed JSON request payload
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return new AppError('Invalid JSON payload in request body.', 400);
  }

  // Invalid MongoDB ObjectId
  if (err.name === 'CastError') {
    return new AppError(`Invalid identifier format for ${err.path || 'resource'}.`, 400);
  }

  // Mongoose Schema Validation Error
  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors || {}).map((item) => ({
      field: item.path,
      message: item.message,
    }));
    return new AppError(
      details[0]?.message || 'Validation failed.',
      400,
      details
    );
  }

  // MongoDB Duplicate Key Constraint (e.g., unique email or student-drive pair)
  if (err.code === 11000) {
    const duplicateFields = Object.keys(err.keyPattern || err.keyValue || {});
    if (duplicateFields.includes('email')) {
      return new AppError('An account with this email address already exists.', 409);
    }
    if (duplicateFields.includes('studentId') && duplicateFields.includes('driveId')) {
      return new AppError('You are already registered for this placement drive.', 409);
    }
    return new AppError('Duplicate record detected.', 409);
  }

  // JWT Errors
  if (err.name === 'TokenExpiredError') {
    return new AppError('Your session has expired. Please log in again.', 401);
  }
  if (err.name === 'JsonWebTokenError') {
    return new AppError('Invalid authentication token.', 401);
  }

  // CORS origin rejection
  if (err.message && err.message.startsWith('CORS blocked:')) {
    return new AppError(err.message, 403);
  }

  return new AppError(
    env.nodeEnv === 'production' ? 'Internal server error.' : err.message || 'Internal server error.',
    err.statusCode || 500
  );
};

const globalErrorHandler = (err, req, res, _next) => {
  const normalized = normalizeError(err);

  logError({
    requestId: req.requestId || null,
    method: req.method,
    path: req.originalUrl,
    statusCode: normalized.statusCode,
    message: err.message,
    stack: env.nodeEnv !== 'production' ? err.stack : undefined,
  });

  if (env.nodeEnv !== 'production' && normalized.statusCode >= 500) {
    console.error(`[ERROR] ${req.method} ${req.originalUrl}:`, err);
  }

  const safeMessage =
    normalized.statusCode >= 500 && env.nodeEnv === 'production'
      ? 'Something went wrong on the server. Please try again later.'
      : normalized.message;

  return sendError(res, normalized.statusCode, safeMessage, normalized.details || null);
};

module.exports = {
  notFoundHandler,
  globalErrorHandler,
};
