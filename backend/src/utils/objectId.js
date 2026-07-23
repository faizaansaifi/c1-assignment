const mongoose = require('mongoose');

function isValidObjectId(id) {
  if (typeof id !== 'string' || !id) {
    return false;
  }
  return mongoose.Types.ObjectId.isValid(id) && String(new mongoose.Types.ObjectId(id)) === id;
}

module.exports = { isValidObjectId };
