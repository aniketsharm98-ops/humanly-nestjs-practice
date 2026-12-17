const { ZodError } = require('zod');

function validate(schema, source = 'body') {
  return (req, _res, next) => {
    try {
      const parsed = schema.parse(req[source]);
      req[source] = parsed;
      return next();
    } catch (err) {
      if (err instanceof ZodError) {
        const details = err.errors.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        }));
        return next({
          statusCode: 400,
          message: details[0]?.message || 'Validation failed',
          details,
        });
      }
      return next(err);
    }
  };
}

function validateIdParam(paramName = 'id') {
  return (req, _res, next) => {
    const raw = req.params[paramName];
    if (!/^\d+$/.test(String(raw || '')) || Number(raw) <= 0 || !Number.isSafeInteger(Number(raw))) {
      return next({
        statusCode: 400,
        message: `Invalid ${paramName} parameter. Must be a positive integer.`,
      });
    }
    return next();
  };
}

module.exports = validate;
module.exports.validateIdParam = validateIdParam;
