const { errorResponse } = require('../utils/apiResponse');
const { StatusCodes } = require('http-status-codes');
const logger = require('../utils/logger');

const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      logger.warn(`Role Middleware: Authorization failed. User or role not found on request object. Was 'protect' middleware used before this?`);
      return errorResponse(res, 'Not authorized to access this resource', StatusCodes.UNAUTHORIZED);
    }

    if (!allowedRoles.includes(req.user.role)) {
       logger.warn(`Role Middleware: Authorization DENIED. User role '${req.user.role}' is not in allowed roles: [${allowedRoles.join(', ')}]. User: ${req.user.email}, Resource: ${req.method} ${req.originalUrl}`);
       return errorResponse(res, `Forbidden: Your role ('${req.user.role}') is not authorized to access this resource.`, StatusCodes.FORBIDDEN);
    }
    logger.debug(`Role Middleware: Role '${req.user.role}' AUTHORIZED for user: ${req.user.email} on ${req.method} ${req.originalUrl}`);
    next();
  };
};

const authorizeDoctor = authorizeRoles('doctor');

module.exports = {
    authorizeRoles,
    authorizeDoctor,
};