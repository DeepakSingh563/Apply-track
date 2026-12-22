const { AppError } = require('../utils/AppError');

function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      return next(new AppError(errors[0]?.message || 'Validation failed', 400, { errors }));
    }
    req[source] = result.data;
    return next();
  };
}

module.exports = { validate };
