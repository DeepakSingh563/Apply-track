const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const parseOrigins = (value) =>
  (value || '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  isTest: process.env.NODE_ENV === 'test',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/applytrack',
  mongoDbName: (process.env.MONGO_DB_NAME || 'applytrack').trim(),
  jwtAccessSecret:
    process.env.JWT_ACCESS_SECRET ||
    (process.env.NODE_ENV === 'production' ? '' : 'dev-access-secret-change-in-production-32chars'),
  jwtRefreshSecret:
    process.env.JWT_REFRESH_SECRET ||
    (process.env.NODE_ENV === 'production' ? '' : 'dev-refresh-secret-change-in-production-32chars'),
  jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  clientUrls: parseOrigins(process.env.CLIENT_URL || 'http://localhost:5173'),
  extensionIds: (process.env.EXTENSION_ID || '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean),
};

function validateEnv() {
  const missing = [];
  if (!env.mongoUri) missing.push('MONGO_URI');
  if (!env.jwtAccessSecret) missing.push('JWT_ACCESS_SECRET');
  if (!env.jwtRefreshSecret) missing.push('JWT_REFRESH_SECRET');

  if (env.isProd && missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
}

module.exports = { env, validateEnv };
