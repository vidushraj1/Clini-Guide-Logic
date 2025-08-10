const jwt = require('jsonwebtoken');
const asyncHandler = require('express-async-handler');
const User = require('../models/User');
const config = require('../config');
const { errorResponse } = require('../utils/apiResponse');
const { StatusCodes } = require('http-status-codes');
const logger = require('../utils/logger');

const protect = asyncHandler(async (req, res, next) => {
  let token;
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    try {
      token = authHeader.split(' ')[1];
      if (!token) {
         logger.warn('Auth Middleware: No token found after Bearer scheme.');
         return errorResponse(res, 'Not authorized, token missing', StatusCodes.UNAUTHORIZED);
      }

      const decoded = jwt.verify(token, config.jwtSecret);

      req.user = await User.findById(decoded.id).select('-password');

      if (!req.user) {
        logger.warn(`Auth Middleware: User not found for token ID ${decoded.id}. Token might be stale.`);
        return errorResponse(res, 'Not authorized, user not found', StatusCodes.UNAUTHORIZED);
      }
      logger.debug(`Auth Middleware: User authenticated: ${req.user.email} (ID: ${req.user._id})`);
      next();

    } catch (error) {
      logger.error('Auth Middleware: Token verification failed:', error.name, error.message);
      if (error.name === 'JsonWebTokenError') {
        return errorResponse(res, 'Not authorized, invalid token signature', StatusCodes.UNAUTHORIZED);
      } else if (error.name === 'TokenExpiredError') {
        return errorResponse(res, 'Not authorized, token expired', StatusCodes.UNAUTHORIZED);
      }
      return errorResponse(res, 'Not authorized, token validation failed', StatusCodes.UNAUTHORIZED);
    }
  } else {
     logger.warn('Auth Middleware: No Bearer token found in authorization header.');
     return errorResponse(res, 'Not authorized, no token provided', StatusCodes.UNAUTHORIZED);
  }
});

module.exports = { protect };