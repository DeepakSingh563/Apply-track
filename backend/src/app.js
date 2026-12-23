const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');
const { env } = require('./config/env');
const { sanitizeInput } = require('./middleware/sanitize.middleware');
const { notFoundHandler, errorHandler } = require('./middleware/error.middleware');
const { AppError } = require('./utils/AppError');
const apiRoutes = require('./routes');

function isOriginAllowed(origin) {
  if (!origin) return true; // curl, server-to-server, mobile apps
  const normalized = origin.trim().replace(/\/+$/, '');
  if (env.clientUrls.includes(normalized)) return true;

  if (
    env.extensionIds.some((id) => normalized === `chrome-extension://${id}`)
  ) {
    return true;
  }

  // Allow unpacked Chrome extension origins only in development
  if (!env.isProd && normalized.startsWith('chrome-extension://')) {
    return true;
  }

  return false;
}

const app = express();

app.set('trust proxy', 1);

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (isOriginAllowed(origin)) {
        return callback(null, true);
      }
      return callback(new AppError(`Origin not allowed by CORS policy: ${origin}`, 403));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Client-Type'],
  })
);

if (!env.isTest) {
  app.use(morgan(env.isProd ? 'combined' : 'dev'));
}

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());
app.use(sanitizeInput);

app.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    name: 'ApplyTrack API',
    version: '1.0.0',
    docs: '/api/v1/health',
  });
});

app.use('/api/v1', apiRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
