const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const requiredEnvVars = ['MONGODB_URI', 'JWT_SECRET', 'FLASK_AI_URL', 'INTERNAL_API_KEY_FOR_FEEDBACK'];
requiredEnvVars.forEach((varName) => {
  if (!process.env[varName]) {
    console.error(`FATAL ERROR: Environment variable ${varName} is not defined. Check your .env file.`);
    process.exit(1);
  }
});

module.exports = {
  env: process.env.NODE_ENV || 'development',
  port: process.env.PORT || 3000,
  mongodbUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  flaskAiUrl: process.env.FLASK_AI_URL,
  internalApiKey: process.env.INTERNAL_API_KEY_FOR_FEEDBACK,
};