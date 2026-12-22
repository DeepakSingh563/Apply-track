const { env } = require('../config/env');

function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = err.errors;
  let code = err.code;
  let data = err.data;

  // Mongoose invalid ObjectId
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid identifier for ${err.path}`;
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    message = errors[0]?.message || 'Validation failed';
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0] || 'field';
    message = `A record with that ${field} already exists`;
  }

  // Hide unexpected server internals in production
  if (statusCode >= 500 && env.isProd) {
    message = 'Internal server error';
    errors = undefined;
    data = undefined;
  }

  const response = {
    success: false,
    message,
  };
  if (errors) response.errors = errors;
  if (code) response.code = code;
  if (data !== undefined) response.data = data;
  if (!env.isProd && statusCode >= 500 && err.stack) {
    response.stack = err.stack;
  }

  if (!env.isTest && statusCode >= 500) {
    console.error('[ERROR]', err);
  }

  res.status(statusCode).json(response);
}

module.exports = { notFoundHandler, errorHandler };
