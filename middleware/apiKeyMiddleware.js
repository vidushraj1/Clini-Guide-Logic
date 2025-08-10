const config = require('../config');
const { errorResponse } = require('../utils/apiResponse');
const { StatusCodes } = require('http-status-codes');
const logger = require('../utils/logger');

const authenticateInternalApiKey = (req, res, next) => {
    const apiKeyHeaderName = 'x-internal-api-key';
    const providedApiKey = req.headers[apiKeyHeaderName];

    if (!config.internalApiKey || config.internalApiKey.length < 10) { 
        logger.error("Security Alert: Internal API Key is not configured or is too short on the server. Denying internal access.");
        return errorResponse(res, "Server configuration error preventing internal access.", StatusCodes.INTERNAL_SERVER_ERROR);
    }

    if (providedApiKey && providedApiKey === config.internalApiKey) {
        logger.info(`Internal API Key authenticated successfully for request: ${req.method} ${req.originalUrl}`);
        next();
    } else {
        logger.warn(`Internal API Key authentication failed. Key provided: ${providedApiKey ? 'Yes (masked)' : 'No'}. Request: ${req.method} ${req.originalUrl}`);
        return errorResponse(res, "Unauthorized", StatusCodes.UNAUTHORIZED);
    }
};

module.exports = { authenticateInternalApiKey };