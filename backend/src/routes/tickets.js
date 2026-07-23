const express = require('express');
const ticketController = require('../controllers/ticketController');
const { validate } = require('../middleware/validate');
const requireTicketId = require('../middleware/requireTicketId');
const {
  listTicketsQuerySchema,
  createTicketBodySchema,
  updateTicketBodySchema,
  forbiddenStatusBodySchema,
  transitionStatusBodySchema,
  createCommentBodySchema,
} = require('../validation/schemas');

const router = express.Router();

router.get('/', validate(listTicketsQuerySchema), ticketController.listTickets);

router.post('/', validate(createTicketBodySchema), ticketController.createTicket);

router.patch(
  '/:id/status',
  requireTicketId,
  validate(transitionStatusBodySchema),
  ticketController.transitionTicketStatus
);

router.post(
  '/:id/comments',
  requireTicketId,
  validate(createCommentBodySchema),
  ticketController.addComment
);

router.get('/:id', requireTicketId, ticketController.getTicketById);

router.patch(
  '/:id',
  requireTicketId,
  validate(forbiddenStatusBodySchema),
  validate(updateTicketBodySchema),
  ticketController.updateTicket
);

module.exports = router;
