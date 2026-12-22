class AppError extends Error {
  constructor(message, statusCode = 500, extra = {}) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    if (extra.errors) this.errors = extra.errors;
    if (extra.code) this.code = extra.code;
    if (extra.data !== undefined) this.data = extra.data;
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = { AppError };
