const app = require('./app');
const config = require('./config/config');
const { connectDB } = require('./config/db');
const logger = require('./utils/logger');

// Handle uncaught exceptions (synchronous errors)
process.on('uncaughtException', (err) => {
  logger.error('UNCAUGHT EXCEPTION! 💥 Shutting down...');
  logger.error(err.name, err.message);
  process.exit(1);
});

// Connect to MongoDB
connectDB();

// Start server
const port = config.app.port;
const server = app.listen(port, () => {
  logger.info(`Server running in ${config.app.env} mode on port ${port}...`);
});

// Handle unhandled promise rejections (asynchronous errors)
process.on('unhandledRejection', (err) => {
  logger.error('UNHANDLED REJECTION! 💥 Shutting down...');
  logger.error(err.name, err.message);
  
  // Gracefully close the server
  server.close(() => {
    process.exit(1);
  });
});

// Handle SIGTERM signal (for Heroku, etc.)
process.on('SIGTERM', () => {
  logger.info('👋 SIGTERM RECEIVED. Shutting down gracefully');
  server.close(() => {
    logger.info('💥 Process terminated!');
  });
});
