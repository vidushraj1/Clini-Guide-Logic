const axios = require('axios');
const config = require('../config');
const logger = require('../utils/logger');

const flaskApiClient = axios.create({
  baseURL: config.flaskAiUrl,
  timeout: 95000,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

/**
 * @param {object} payload
 * @returns {Promise<object>}
 * @throws {Error}
 */
const callReasoningAPI = async (payload) => {
  const endpoint = '/api/reason';
  try {
    const logPayloadSummary = {
        session_id: payload.session_id,
        user_input_length: payload.user_input?.length,
        history_length: payload.history?.length,
        profile_keys: payload.profile ? Object.keys(payload.profile) : [],
        symptoms_count: payload.symptoms?.length,
    };
    logger.debug(`Calling Flask AI [${endpoint}] with payload summary: ${JSON.stringify(logPayloadSummary)}`);

    const response = await flaskApiClient.post(endpoint, payload);
    logger.debug(`Flask AI Raw Response Status: ${response.status}`);
    logger.debug(`Flask AI Raw Response Headers: ${JSON.stringify(response.headers)}`);
    logger.debug(`Flask AI Raw Response Body Type: ${typeof response.data}`);
    try {
        logger.debug(`Flask AI Raw Response Body Content: ${JSON.stringify(response.data)}`);
    } catch (stringifyError){
         logger.error(`Flask AI Raw Response Body Content (non-JSON or stringify failed): ${response.data}`);
    }
    if (response.status >= 200 && response.status < 300 && response.data && typeof response.data === 'object' && response.data.ai_response) {

        const aiResponseObject = response.data.ai_response;
        if (typeof aiResponseObject !== 'object' || aiResponseObject === null) {
            logger.error(`Invalid ai_response structure received from Flask (nested field is not object): Type=${typeof aiResponseObject}, Value=${JSON.stringify(aiResponseObject)}`);
            throw new Error('AI service returned invalid response structure (nested ai_response is not an object).');
        }
        logger.info(`Flask AI [${endpoint}] call successful. Status: ${response.status}. AI Response Keys: ${Object.keys(aiResponseObject)}`);
        return response.data;

    } else {
         logger.error(`Flask AI [${endpoint}] call returned success status (${response.status}) but invalid data structure or missing ai_response key: ${JSON.stringify(response.data)}`);
         throw new Error('AI service returned an unexpected success response format or was missing data.');
    }

  } catch (error) {
    logger.error(`Error calling Flask AI [${endpoint}]: ${error.message}`, error);
    let errorMessage = 'Failed to communicate with the AI reasoning service.';

    if (error.response) {
      logger.error(`Flask AI Response Status: ${error.response.status}`);
      logger.error(`Flask AI Response Data: ${JSON.stringify(error.response.data)}`);
      const flaskError = error.response.data?.error || error.response.data?.message || 'Unknown AI Service Error';
      errorMessage = `AI Service Error (${error.response.status}): ${flaskError}`;
    } else if (error.request) {
      logger.error('Flask AI service did not respond (request made but no response received).');
      errorMessage = `The AI service timed out (${(flaskApiClient.defaults.timeout || 95000) / 1000}s) or is unreachable. Please check the AI service and network connection.`;
    } else {
      logger.error(`Error setting up request to Flask AI service: ${error.message}`);
      errorMessage = `Internal error occurred while contacting the AI service: ${error.message}`;
    }
    throw new Error(errorMessage);
  }
};

module.exports = {
  callReasoningAPI,
};