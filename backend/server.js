const dotenv = require('dotenv');
const path = require('path');

// Load environment variables from backend/.env before importing routes or DB config
dotenv.config({ path: path.resolve(__dirname, '.env') });

const app = require('./app');
const connectDB = require('./config/db');
const { ensureUploadDirs } = require('./utils/fileHelper');
const { ensureDefaultSources, startSyncScheduler } = require('./services/externalSyncService');

// Use the port from .env or default to 5000 for local development
const PORT = Number(process.env.PORT) || 5000;

let server;

// Start the server only after required folders and MongoDB Atlas are ready
const startServer = async () => {
  try {
    await ensureUploadDirs();
    await connectDB();

    // Seed default external API sources and start the 12-hour sync scheduler
    ensureDefaultSources()
      .then(() => startSyncScheduler())
      .catch((err) => console.error('External source init warning:', err.message));

    server = app.listen(PORT, () => {
      console.log(`OpportunityHub backend running on http://localhost:${PORT}`);
      console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  } catch (error) {
    console.error('Failed to start OpportunityHub server:', error.message);
    process.exit(1);
  }
};

// Gracefully close the HTTP server and MongoDB connection on stop signals
const shutdown = (signal) => {
  console.log(`\n${signal} received. Shutting down gracefully...`);
  if (server) {
    server.close(() => {
      const mongoose = require('mongoose');
      mongoose.connection
        .close(false)
        .then(() => {
          console.log('MongoDB connection closed.');
          process.exit(0);
        })
        .catch(() => process.exit(1));
    });
  } else {
    process.exit(0);
  }
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Promise Rejection:', reason);
});

startServer();
