const app = require('./app');
const connectDB = require('./config/db');
const env = require('./config/env');
const logger = require('./utils/logger');
const dns = require('dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);

const start = async () => {
  try {
    await connectDB();
    app.listen(env.port, () => {
      logger.info(`API server running on port ${env.port} in ${env.nodeEnv} mode`);
    });
  } catch (error) {
    logger.error('Failed to start server', { message: error.message, stack: error.stack });
    process.exit(1);
  }
};

start();
