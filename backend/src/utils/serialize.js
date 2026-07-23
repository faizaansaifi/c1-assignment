const { getValidNextStatuses } = require('../domain/ticketStateMachine');

function toUserSummary(user) {
  if (!user) {
    return null;
  }

  const json = typeof user.toJSON === 'function' ? user.toJSON() : user;
  return {
    id: json.id || String(json._id),
    name: json.name,
    email: json.email,
    role: json.role,
  };
}

function refId(doc, field) {
  const value = doc[field];
  if (value == null) {
    return null;
  }
  if (typeof value === 'object' && value._id) {
    return value._id.toString();
  }
  return value.toString();
}

function populatedUser(doc, field) {
  if (!doc.populated?.(field)) {
    return null;
  }
  return toUserSummary(doc[field]);
}

function serializeComment(comment) {
  const json = typeof comment.toJSON === 'function' ? comment.toJSON() : comment;
  return {
    id: json.id,
    ticketId: refId(comment, 'ticketId') || json.ticketId,
    message: json.message,
    createdBy: refId(comment, 'createdBy') || json.createdBy,
    createdByUser: populatedUser(comment, 'createdBy'),
    createdAt: json.createdAt,
  };
}

function serializeTicket(ticket, { includeComments = false, comments = [] } = {}) {
  const json = typeof ticket.toJSON === 'function' ? ticket.toJSON() : ticket;

  const result = {
    id: json.id,
    title: json.title,
    description: json.description,
    priority: json.priority,
    status: json.status,
    assignedTo: refId(ticket, 'assignedTo'),
    assignedToUser: populatedUser(ticket, 'assignedTo'),
    createdBy: refId(ticket, 'createdBy') || json.createdBy,
    createdByUser: populatedUser(ticket, 'createdBy'),
    validNextStates: getValidNextStatuses(json.status),
    createdAt: json.createdAt,
    updatedAt: json.updatedAt,
  };

  if (includeComments) {
    result.comments = comments.map(serializeComment);
  }

  return result;
}

module.exports = {
  toUserSummary,
  serializeTicket,
  serializeComment,
};
