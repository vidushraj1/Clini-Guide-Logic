const express = require('express');
const morgan = require('morgan');
const cors = require('cors');
const path = require('path');
const mongoose = require('mongoose');

const config = require('./config');
const connectDB = require('./config/db');
const logger = require('./utils/logger');
const { errorHandler } = require('./middleware/errorMiddleware');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const chatRoutes = require('./routes/chatRoutes');
const feedbackRoutes = require('./routes/feedbackRoutes');
const app = express();

connectDB();
app.use(cors());

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

if (config.env === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('short'));
}

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/feedback', feedbackRoutes);

app.get('/', (req, res) => {
  res.status(200).json({
       status: 'ok',
       message: `MedRecommend API MVP [${config.env}] is running.`
    });
});

app.get('/favicon.ico', (req, res) => res.status(204).end());

app.use((req, res, next) => {
   const error = new Error(`Resource Not Found - ${req.method} ${req.originalUrl}`);
   error.statusCode = 404;
   next(error);
});

app.use(errorHandler);

const PORT = config.port;
const server = app.listen(PORT, () => {
  logger.info(`Server running in ${config.env} mode on port ${PORT}`);
  logger.info(`Flask AI Service URL configured: ${config.flaskAiUrl}`);
});

const shutdown = (signal) => {
   logger.warn(`Received signal: ${signal}. Initiating graceful shutdown...`);
   server.close((err) => {
     if (err) {
        logger.error('Error closing HTTP server:', err);
        process.exit(1);
     }
     logger.info('HTTP server closed successfully.');
     mongoose.connection.close(false).then(() => {
       logger.info('MongoDB connection closed successfully.');
       process.exit(0);
     }).catch(mongoErr => {
        logger.error('Error closing MongoDB connection during shutdown:', mongoErr);
        process.exit(1);
     });
   });

   setTimeout(() => {
      logger.error('Graceful shutdown timed out. Forcing exit.');
      process.exit(1);
   }, 15000);
 };

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Promise Rejection at:', promise, 'Reason:', reason);
});

process.on('uncaughtException', (err) => {
   logger.error('Uncaught Exception thrown:', err);
   shutdown('Uncaught Exception');
});

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));