const { ZodError } = require('zod');
const AppError = require('../errors/AppError');

/**
 * Format Zod issues into { field: [messages] } for api-contract error.details.
 */
function formatZodDetails(error) {
  /** @type {Record<string, string[]>} */
  const details = {};

  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? String(issue.path[issue.path.length - 1]) : '_form';
    if (!details[key]) {
      details[key] = [];
    }
    details[key].push(issue.message);
  }

  return details;
}

/**
 * Express middleware factory. Schema is a Zod schema expecting { body, query, params }.
 * Replaces req.body / req.query / req.params with parsed values on success.
 */
function validate(schema) {
  return (req, _res, next) => {
    try {
      const parsed = schema.parse({
        body: req.body,
        query: req.query,
        params: req.params,
      });

      if (parsed.body !== undefined) {
        req.body = parsed.body;
      }
      if (parsed.query !== undefined) {
        req.query = parsed.query;
      }
      if (parsed.params !== undefined) {
        req.params = parsed.params;
      }

      next();
    } catch (err) {
      if (err instanceof ZodError) {
        next(
          new AppError('VALIDATION_ERROR', 'Validation failed', 400, formatZodDetails(err))
        );
        return;
      }
      next(err);
    }
  };
}

module.exports = { validate, formatZodDetails };
