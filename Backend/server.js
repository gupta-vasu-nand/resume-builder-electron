require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const fs = require('fs-extra');
const http = require('http');

const app = require('./app');
const logger = require('./config/logger');
const database = require('./config/database');

const PORT = process.env.PORT || 3000;
const server = http.createServer(app);

// Ensure required directories exist
const ensureDirectories = async () => {
  const dirs = [
    path.join(__dirname, '../uploads'),
    path.join(__dirname, '../uploads/profiles'),
    path.join(__dirname, '../uploads/projects'),
    path.join(__dirname, '../uploads/certifications'),
    path.join(__dirname, '../uploads/publications'),
    path.join(__dirname, '../uploads/portfolio'),
    path.join(__dirname, '../exports'),
    path.join(__dirname, '../exports/pdf'),
    path.join(__dirname, '../exports/docx'),
    path.join(__dirname, '../logs')
  ];

  for (const dir of dirs) {
    await fs.ensureDir(dir);
    logger.info(`Ensured directory: ${dir}`);
  }
};

// Start server
const startServer = async () => {
  try {
    // Ensure directories exist
    await ensureDirectories();

    // Connect to MongoDB
    await database.connect();
    logger.info('Connected to MongoDB successfully');

    // Start listening
    server.listen(PORT, '127.0.0.1', () => {
      logger.info(`Server running on http://127.0.0.1:${PORT}`);
      logger.info(`Environment: ${process.env.NODE_ENV}`);
      
      // Notify parent process that server is ready
      if (process.send) {
        process.send('ready');
      }
      
      // Also log to console for Electron to capture
      console.log(`Server is ready on http://127.0.0.1:${PORT}`);
    });

  } catch (error) {
    logger.error('Failed to start server:', error);
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Handle server errors
server.on('error', (error) => {
  logger.error('Server error:', error);
  console.error('Server error:', error);
});

// Graceful shutdown
const gracefulShutdown = async () => {
  logger.info('Received shutdown signal');
  console.log('Received shutdown signal');
  
  server.close(async () => {
    logger.info('HTTP server closed');
    console.log('HTTP server closed');
    
    try {
      await mongoose.connection.close();
      logger.info('MongoDB connection closed');
      console.log('MongoDB connection closed');
      
      process.exit(0);
    } catch (error) {
      logger.error('Error during shutdown:', error);
      console.error('Error during shutdown:', error);
      process.exit(1);
    }
  });

  // Force close after timeout
  setTimeout(() => {
    logger.error('Could not close connections in time, forcefully shutting down');
    console.error('Could not close connections in time, forcefully shutting down');
    process.exit(1);
  }, 10000);
};

// Handle shutdown signals
process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);
process.on('SIGUSR2', gracefulShutdown); // For nodemon restarts

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  console.error('Uncaught Exception:', error);
  gracefulShutdown();
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

// Start the server
startServer();

module.exports = server;