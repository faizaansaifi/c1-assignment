const Ticket = require('../models/Ticket');
const Comment = require('../models/Comment');
const User = require('../models/User');
const AppError = require('../errors/AppError');
const { canTransition, getValidNextStatuses } = require('../domain/ticketStateMachine');
const { serializeTicket, serializeComment } = require('../utils/serialize');

const USER_POPULATE = [
  { path: 'assignedTo', select: 'name email role' },
  { path: 'createdBy', select: 'name email role' },
];

async function assertUserExists(userId, fieldName) {
  if (!userId) {
    return;
  }
  const exists = await User.exists({ _id: userId });
  if (!exists) {
    const message = `User not found for ${fieldName}`;
    throw new AppError('INVALID_USER', message, 400, {
      [fieldName]: [message],
    });
  }
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function listTickets(req, res, next) {
  try {
    const { q, status: statuses } = req.query;
    const filter = {};

    if (statuses.length > 0) {
      filter.status = { $in: statuses };
    }

    if (q) {
      const pattern = new RegExp(escapeRegex(q), 'i');
      filter.$or = [{ title: pattern }, { description: pattern }];
    }

    const tickets = await Ticket.find(filter)
      .populate(USER_POPULATE)
      .sort({ createdAt: -1 });

    res.status(200).json({
      tickets: tickets.map((ticket) => serializeTicket(ticket)),
    });
  } catch (err) {
    next(err);
  }
}

async function createTicket(req, res, next) {
  try {
    const { title, description, priority, createdBy, assignedTo } = req.body;

    await assertUserExists(createdBy, 'createdBy');
    if (assignedTo) {
      await assertUserExists(assignedTo, 'assignedTo');
    }

    const ticket = await Ticket.create({
      title,
      description,
      priority,
      status: 'Open',
      createdBy,
      assignedTo: assignedTo ?? null,
    });

    await ticket.populate(USER_POPULATE);

    res.status(201).json({
      ticket: serializeTicket(ticket),
    });
  } catch (err) {
    next(err);
  }
}

async function getTicketById(req, res, next) {
  try {
    const { id } = req.params;

    const ticket = await Ticket.findById(id).populate(USER_POPULATE);
    if (!ticket) {
      throw new AppError('NOT_FOUND', 'Ticket not found', 404);
    }

    const comments = await Comment.find({ ticketId: ticket._id })
      .populate({ path: 'createdBy', select: 'name email role' })
      .sort({ createdAt: 1 });

    res.status(200).json({
      ticket: serializeTicket(ticket, { includeComments: true, comments }),
    });
  } catch (err) {
    next(err);
  }
}

async function updateTicket(req, res, next) {
  try {
    const { id } = req.params;
    const updates = req.body;

    if (Object.prototype.hasOwnProperty.call(updates, 'assignedTo')) {
      if (updates.assignedTo) {
        await assertUserExists(updates.assignedTo, 'assignedTo');
      }
    }

    const ticket = await Ticket.findById(id);
    if (!ticket) {
      throw new AppError('NOT_FOUND', 'Ticket not found', 404);
    }

    if (updates.title !== undefined) ticket.title = updates.title;
    if (updates.description !== undefined) ticket.description = updates.description;
    if (updates.priority !== undefined) ticket.priority = updates.priority;
    if (updates.assignedTo !== undefined) ticket.assignedTo = updates.assignedTo;

    await ticket.save();
    await ticket.populate(USER_POPULATE);

    res.status(200).json({
      ticket: serializeTicket(ticket),
    });
  } catch (err) {
    next(err);
  }
}

async function transitionTicketStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status: requestedStatus } = req.body;

    const ticket = await Ticket.findById(id);
    if (!ticket) {
      throw new AppError('NOT_FOUND', 'Ticket not found', 404);
    }

    const currentStatus = ticket.status;

    if (!canTransition(currentStatus, requestedStatus)) {
      throw new AppError(
        'INVALID_TRANSITION',
        `Invalid status transition: ${currentStatus} → ${requestedStatus}`,
        400,
        {
          currentStatus,
          requestedStatus,
          validNextStates: getValidNextStatuses(currentStatus),
        }
      );
    }

    ticket.status = requestedStatus;
    await ticket.save();
    await ticket.populate(USER_POPULATE);

    res.status(200).json({
      ticket: serializeTicket(ticket),
    });
  } catch (err) {
    next(err);
  }
}

async function addComment(req, res, next) {
  try {
    const { id } = req.params;
    const { message, createdBy } = req.body;

    const ticketExists = await Ticket.exists({ _id: id });
    if (!ticketExists) {
      throw new AppError('NOT_FOUND', 'Ticket not found', 404);
    }

    await assertUserExists(createdBy, 'createdBy');

    const comment = await Comment.create({
      ticketId: id,
      message,
      createdBy,
    });

    await comment.populate({ path: 'createdBy', select: 'name email role' });

    res.status(201).json({
      comment: serializeComment(comment),
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listTickets,
  createTicket,
  getTicketById,
  updateTicket,
  transitionTicketStatus,
  addComment,
};
