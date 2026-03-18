const logger = require('../config/logger');

// Define HTTP_STATUS locally to avoid import issues
const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL_SERVER: 500
};

const errorHandler = (err, req, res, next) => {
  // Log error
  logger.logError(err, req);

  // Default error
  let statusCode = err.statusCode || HTTP_STATUS.INTERNAL_SERVER;
  let message = err.message || 'Internal server error';
  let errors = err.errors || null;

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    statusCode = HTTP_STATUS.BAD_REQUEST;
    message = 'Validation error';
    errors = Object.values(err.errors).map(e => ({
      field: e.path,
      message: e.message
    }));
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    statusCode = HTTP_STATUS.CONFLICT;
    message = 'Duplicate key error';
    errors = [{
      field: Object.keys(err.keyPattern)[0],
      message: 'This value already exists'
    }];
  }

  // Multer error
  if (err.code === 'LIMIT_FILE_SIZE') {
    statusCode = HTTP_STATUS.BAD_REQUEST;
    message = 'File too large';
  }

  // Send response
  res.status(statusCode).json({
    success: false,
    message,
    errors: errors,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
};

module.exports = errorHandler;