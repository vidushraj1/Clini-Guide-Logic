const { StatusCodes, getReasonPhrase } = require('http-status-codes');
const logger = require('../utils/logger');
const config = require('../config');

const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || StatusCodes.INTERNAL_SERVER_ERROR;
  let message = err.message || getReasonPhrase(statusCode) || 'An unexpected error occurred on the server.';

   logger.error(`Error encountered on [${req.method}] ${req.originalUrl}: ${err.name || 'Error'} - ${err.message}`, err);
  if (err.name === 'CastError' && err.kind === 'ObjectId') {
    statusCode = StatusCodes.BAD_REQUEST;
    message = `Invalid identifier format provided for resource: ${err.value}`;
  }

  else if (err.name === 'MongoServerError' && err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    const value = err.keyValue[field];
    statusCode = StatusCodes.CONFLICT;
    message = `The provided ${field} ('${value}') is already associated with an existing account.`;
  }

  else if (err.name === 'ValidationError') {
    statusCode = StatusCodes.BAD_REQUEST;
    const errors = Object.values(err.errors).map(el => el.message);
    message = `Validation Failed: ${errors.join('. ')}`;
     logger.warn(`Validation Errors during ${req.method} ${req.originalUrl}: ${errors.join('; ')}`);
  }

  else if (err.name === 'JsonWebTokenError') {
     statusCode = StatusCodes.UNAUTHORIZED;
     message = 'Invalid token provided. Access denied.';
   } else if (err.name === 'TokenExpiredError') {
     statusCode = StatusCodes.UNAUTHORIZED;
     message = 'Your session has expired. Please log in again.';
   }

   if (statusCode < 400) {
       logger.warn(`Error handler caught non-error status code ${statusCode} with error message: ${message}. Resetting to 500.`);
       statusCode = StatusCodes.INTERNAL_SERVER_ERROR;
   }

  res.status(statusCode).json({
    success: false,
    message: message,
    stack: config.env === 'development' ? err.stack : undefined,
  });
};

module.exports = { errorHandler };