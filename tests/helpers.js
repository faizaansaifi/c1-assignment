const User = require('../backend/src/models/User');
const Ticket = require('../backend/src/models/Ticket');

let userCounter = 0;

async function createTestUser(overrides = {}) {
  userCounter += 1;
  const user = await User.create({
    name: 'Test Agent',
    email: `agent-${userCounter}-${Date.now()}@test.internal`,
    role: 'Agent',
    ...overrides,
  });
  return user;
}

async function createTicketAtStatus({ status, createdBy, title = `Ticket in ${status}` }) {
  const ticket = await Ticket.create({
    title,
    description: 'Test ticket description',
    priority: 'Medium',
    status,
    createdBy,
  });
  return ticket;
}

module.exports = {
  createTestUser,
  createTicketAtStatus,
};
