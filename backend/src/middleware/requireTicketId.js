const AppError = require('../errors/AppError');
const { isValidObjectId } = require('../utils/objectId');

/**
 * Reject malformed ticket ids with 404 (same as missing ticket per api-contract).
 */
function requireTicketId(req, _res, next) {
  if (!isValidObjectId(req.params.id)) {
    next(new AppError('NOT_FOUND', 'Ticket not found', 404));
    return;
  }
  next();
}

module.exports = requireTicketId;
