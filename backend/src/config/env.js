const path = require('path');
const dotenv = require('dotenv');

dotenv.config();

const toList = (value) => {
  if (!value) return [];
  return value.split(',').map((item) => item.trim()).filter(Boolean);
};

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 5000),
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/miam_cms',
  jwtSecret: process.env.JWT_SECRET || 'change-this-dev-secret',
  jwtFallbackSecret: process.env.JWT_SECRET_FALLBACK || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  corsOrigin: toList(process.env.CORS_ORIGIN),
  uploadDir: path.resolve(process.cwd(), process.env.UPLOAD_DIR || 'uploads'),
  maxFileSizeMb: Number(process.env.MAX_FILE_SIZE_MB || 8),
  logLevel: process.env.LOG_LEVEL || 'info',
};

module.exports = env;
