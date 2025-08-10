const { StatusCodes, getReasonPhrase } = require('http-status-codes');
const config = require('../config');

/**
 * @param {object} res
 * @param {string} message
 * @param {*} [data=null]
 * @param {number} [statusCode=StatusCodes.OK]
 */
const successResponse = (res, message, data = null, statusCode = StatusCodes.OK) => {
  return res.status(statusCode).json({
    success: true,
    message: message || getReasonPhrase(statusCode) || 'Success',
    data: data,
  });
};

/**
 * @param {object} res
 * @param {string} message 
 * @param {number} [statusCode=StatusCodes.INTERNAL_SERVER_ERROR]
 * @param {*} [errorDetails=null]
 */
const errorResponse = (res, message, statusCode = StatusCodes.INTERNAL_SERVER_ERROR, errorDetails = null) => {
  if (statusCode < 400) {
      console.warn(`Warning: errorResponse called with non-error status code ${statusCode}. Adjusting to 500.`);
      statusCode = StatusCodes.INTERNAL_SERVER_ERROR;
  }

  const responsePayload = {
    success: false,
    message: message || getReasonPhrase(statusCode) || 'An unexpected error occurred.',
  };
  if (errorDetails && config.env === 'development') {
    responsePayload.errorDetails = errorDetails instanceof Error ? errorDetails.message : errorDetails;
  }

  return res.status(statusCode).json(responsePayload);
};

module.exports = { successResponse, errorResponse };