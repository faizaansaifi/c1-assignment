const User = require('../models/User');
const { toUserSummary } = require('../utils/serialize');

async function listUsers(_req, res, next) {
  try {
    const users = await User.find().sort({ name: 1 });
    res.status(200).json({
      users: users.map(toUserSummary),
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listUsers,
};
