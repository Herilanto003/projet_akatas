/**
 * Error handling middleware
 * @param {object} err - Error object
 * @param {object} req - Express request object
 * @param {object} res - Express response object
 * @param {function} next - Express next function
 */
const errorHandler = (err, req, res, next) => {
  console.error('Error:', err);

  // Default error
  let error = {
    success: false,
    message: err.message || 'Internal Server Error',
    statusCode: err.statusCode || 500
  };

  // Prisma errors
  if (err.code && err.code.startsWith('P')) {
    switch (err.code) {
      case 'P2002':
        error.message = 'Resource already exists';
        error.statusCode = 400;
        break;
      case 'P2025':
        error.message = 'Resource not found';
        error.statusCode = 404;
        break;
      default:
        error.message = 'Database error';
        error.statusCode = 500;
    }
  }

  // Validation errors from express-validator
  if (err.name === 'ValidationError') {
    error.message = 'Validation error';
    error.statusCode = 400;
    error.errors = Object.values(err.errors).map(e => e.message);
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    error.message = 'Invalid token';
    error.statusCode = 401;
  }

  if (err.name === 'TokenExpiredError') {
    error.message = 'Token expired';
    error.statusCode = 401;
  }

  res.status(error.statusCode).json({
    success: false,
    message: error.message,
    ...(error.errors && { errors: error.errors })
  });
};

module.exports = {
  errorHandler
};