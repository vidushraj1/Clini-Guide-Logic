const mongoose = require('mongoose');
const config = require('./index');
const logger = require('../utils/logger');

let connectionRetries = 5;

const connectDB = async () => {
  try {
    if (!config.mongodbUri) {
      logger.error('FATAL: MONGODB_URI is not defined. Check environment variables.');
      process.exit(1);
    }
    await mongoose.connect(config.mongodbUri, {
       serverSelectionTimeoutMS: 5000,
       socketTimeoutMS: 45000,
    });
    logger.info(`MongoDB Connected: ${mongoose.connection.host}`);
    connectionRetries = 5;

    mongoose.connection.on('error', err => {
      logger.error(`MongoDB connection error after initial connection: ${err}`);
    });
    mongoose.connection.on('disconnected', () => {
      logger.warn('MongoDB disconnected.');
    });

  } catch (error) {
    logger.error(`Initial MongoDB Connection Error: ${error.message}`);
    connectionRetries--;
    if (connectionRetries > 0) {
      logger.info(`Retrying MongoDB connection in 5 seconds... (${connectionRetries} retries left)`);
      setTimeout(connectDB, 5000);
    } else {
       logger.error('FATAL: Could not connect to MongoDB after multiple retries. Exiting.');
       process.exit(1);
    }
  }
};

module.exports = connectDB;