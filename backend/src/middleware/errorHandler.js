const AppError = require('../errors/AppError');

function buildErrorBody(code, message, details) {
  const body = {
    error: {
      code,
      message,
    },
  };

  if (details !== undefined && details !== null && Object.keys(details).length > 0) {
    body.error.details = details;
  }

  return body;
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) {
    res.status(err.statusCode).json(buildErrorBody(err.code, err.message, err.details));
    return;
  }

  // Malformed JSON body
  if (err.type === 'entity.parse.failed') {
    res
      .status(400)
      .json(buildErrorBody('VALIDATION_ERROR', 'Invalid JSON in request body'));
    return;
  }

  // Mongoose document validation
  if (err.name === 'ValidationError') {
    /** @type {Record<string, string[]>} */
    const details = {};
    for (const [key, val] of Object.entries(err.errors)) {
      details[key] = [val.message];
    }
    res.status(400).json(buildErrorBody('VALIDATION_ERROR', 'Validation failed', details));
    return;
  }

  // Invalid ObjectId cast from Mongoose — treat as not found for id lookups
  if (err.name === 'CastError' && (err.path === '_id' || err.path === 'id')) {
    res.status(404).json(buildErrorBody('NOT_FOUND', 'Ticket not found'));
    return;
  }

  // Log full error server-side; never expose stack or driver messages to client
  console.error('[error]', err);

  res.status(500).json(buildErrorBody('INTERNAL_ERROR', 'An unexpected error occurred'));
}

module.exports = errorHandler;
