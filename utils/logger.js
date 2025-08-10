const config = require('../config');
const logger = {
  info: (message) => console.log(`[INFO] ${new Date().toISOString()}: ${message}`),

  warn: (message) => console.warn(`\x1b[33m[WARN]\x1b[0m ${new Date().toISOString()}: ${message}`), // Yellow color

  error: (message, error = null) => {
    console.error(`\x1b[31m[ERROR]\x1b[0m ${new Date().toISOString()}: ${message}`);
    if (error && config.env === 'development') {
      if (error instanceof Error && error.stack) {
         console.error(error.stack);
      } else {
         console.error("Error details:", error);
      }
    } else if (error && config.env !== 'development') {
       console.error(`Prod Error Info: ${error.name || 'N/A'} - ${error.message || 'No message'}`);
    }
  },

  debug: (message) => {
    if (config.env === 'development') {
      console.log(`\x1b[34m[DEBUG]\x1b[0m ${new Date().toISOString()}: ${message}`);
    }
  },
};

module.exports = logger;