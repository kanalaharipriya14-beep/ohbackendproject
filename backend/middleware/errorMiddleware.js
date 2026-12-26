const ApiError = require('../utils/ApiError');

const errorHandler = (err, _req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let errors = err.errors || null;

  // Mongoose invalid ObjectId
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    statusCode = 409;
    const fields = Object.keys(err.keyValue || {});
    if (fields.includes('email')) {
      message = 'An account with this email address already exists.';
    } else if (fields.includes('student') && fields.includes('opportunity')) {
      message = 'You have already completed this action for the selected opportunity.';
    } else {
      message = `Duplicate value for field(s): ${fields.join(', ')}`;
    }
  }

  // Mongoose schema validation error
  if (err.name === 'ValidationError') {
    statusCode = 422;
    errors = Object.values(err.errors || {}).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    message = errors[0]?.message || 'Validation failed';
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token.';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Your session has expired. Please log in again.';
  }

  // MongoDB network / temporary Atlas connectivity errors
  if (err.name === 'MongoServerSelectionError' || err.name === 'MongoNetworkError') {
    statusCode = 503;
    message = 'Database is temporarily unavailable. Please check your connection and try again.';
  }

  // Never leak stack traces or raw internal messages in production
  const isProd = process.env.NODE_ENV === 'production';
  if (statusCode === 500 && isProd && !(err instanceof ApiError)) {
    message = 'Something went wrong on our end. Please try again later.';
  }

  const responseBody = {
    success: false,
    message,
    data: null,
  };

  if (errors && errors.length > 0) {
    responseBody.errors = errors;
  }

  // Avoid noisy stack traces for expected operational errors (e.g., ApiError 503)
  if (!isProd && statusCode >= 500 && !err.isOperational) {
    console.error('[ERROR]', err);
  }

  res.status(statusCode).json(responseBody);
};

module.exports = errorHandler;
