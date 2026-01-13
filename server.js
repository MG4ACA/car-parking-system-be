require('dotenv').config();
const app = require('./src/app');
const logger = require('./src/config/logger');
const { sequelize } = require('./src/models');
const cleanupService = require('./src/services/cleanupService');

const PORT = process.env.PORT || 3000;
let server;

// Database connection and server start
const startServer = async () => {
  try {
    // Test database connection
    await sequelize.authenticate();
    logger.info('Database connection established successfully');

    // Sync database (in development only)
    if (process.env.NODE_ENV === 'development') {
      await sequelize.sync({ alter: false });
      logger.info('Database synchronized');
    }

    // Initialize cleanup scheduler (Phase 4: Image Processing)
    cleanupService.initializeScheduler();
    logger.info('Image cleanup scheduler initialized');

    // Start server
    server = app.listen(PORT, () => {
      logger.info(
        `Server running on port ${PORT} in ${process.env.NODE_ENV || 'development'} mode`
      );
      logger.info(`API available at http://localhost:${PORT}/api`);
    });

    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        logger.error(
          `Port ${PORT} is already in use. Please free up the port or change PORT in .env`
        );
      } else {
        logger.error('Server error:', err);
      }
      process.exit(1);
    });
  } catch (error) {
    logger.error('Unable to start server:', error);
    process.exit(1);
  }
};

// Handle unhandled rejections
process.on('unhandledRejection', (err) => {
  logger.error('Unhandled Rejection:', err);
  process.exit(1);
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  logger.error('Uncaught Exception:', err);
  process.exit(1);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down gracefully');

  // Stop cleanup scheduler
  cleanupService.stopScheduler();

  if (server) {
    server.close(() => {
      logger.info('HTTP server closed');
    });
  }
  await sequelize.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  logger.info('SIGINT received, shutting down gracefully');

  // Stop cleanup scheduler
  cleanupService.stopScheduler();

  if (server) {
    server.close(() => {
      logger.info('HTTP server closed');
    });
  }
  await sequelize.close();
  process.exit(0);
});

startServer();
