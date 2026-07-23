const request = require('supertest');
const app = require('../backend/src/app');
const Ticket = require('../backend/src/models/Ticket');
const {
  STATUSES,
  TRANSITIONS,
  canTransition,
  getValidNextStatuses,
} = require('../backend/src/domain/ticketStateMachine');
const { createTestUser, createTicketAtStatus } = require('./helpers');

const LEGAL_TRANSITIONS = STATUSES.flatMap((from) =>
  TRANSITIONS[from].map((to) => ({ from, to }))
);

function getInvalidTransitions() {
  /** @type {{ from: string, to: string }[]} */
  const invalid = [];

  for (const from of STATUSES) {
    for (const to of STATUSES) {
      if (!canTransition(from, to)) {
        invalid.push({ from, to });
      }
    }
  }

  return invalid;
}

const INVALID_TRANSITIONS = getInvalidTransitions();

describe('ticket status state machine (API)', () => {
  describe('legal transitions', () => {
    test.each(LEGAL_TRANSITIONS)(
      '$from -> $to succeeds and persists',
      async ({ from, to }) => {
        const user = await createTestUser();
        const ticket = await createTicketAtStatus({
          status: from,
          createdBy: user._id,
        });

        const response = await request(app)
          .patch(`/api/tickets/${ticket.id}/status`)
          .send({ status: to });

        expect(response.status).toBe(200);
        expect(response.body.ticket.status).toBe(to);

        const persisted = await Ticket.findById(ticket._id);
        expect(persisted).not.toBeNull();
        expect(persisted.status).toBe(to);
      }
    );
  });

  describe('invalid transitions', () => {
    test.each(INVALID_TRANSITIONS)(
      '$from -> $to is rejected with INVALID_TRANSITION and unchanged in DB',
      async ({ from, to }) => {
        const user = await createTestUser();
        const ticket = await createTicketAtStatus({
          status: from,
          createdBy: user._id,
        });

        const response = await request(app)
          .patch(`/api/tickets/${ticket.id}/status`)
          .send({ status: to });

        expect(response.status).toBe(400);
        expect(response.body).toEqual({
          error: {
            code: 'INVALID_TRANSITION',
            message: `Invalid status transition: ${from} → ${to}`,
            details: {
              currentStatus: from,
              requestedStatus: to,
              validNextStates: getValidNextStatuses(from),
            },
          },
        });

        const persisted = await Ticket.findById(ticket._id);
        expect(persisted).not.toBeNull();
        expect(persisted.status).toBe(from);
      }
    );

    test('Resolved -> In Progress is rejected (invalid reverse transition)', async () => {
      const user = await createTestUser();
      const ticket = await createTicketAtStatus({
        status: 'Resolved',
        createdBy: user._id,
      });

      const response = await request(app)
        .patch(`/api/tickets/${ticket.id}/status`)
        .send({ status: 'In Progress' });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('INVALID_TRANSITION');
      expect(response.body.error.details).toEqual({
        currentStatus: 'Resolved',
        requestedStatus: 'In Progress',
        validNextStates: ['Closed'],
      });

      const persisted = await Ticket.findById(ticket._id);
      expect(persisted.status).toBe('Resolved');
    });

    test.each(STATUSES.filter((status) => status !== 'Closed' && status !== 'Cancelled'))(
      'Closed -> %s is rejected',
      async (toStatus) => {
        const user = await createTestUser();
        const ticket = await createTicketAtStatus({
          status: 'Closed',
          createdBy: user._id,
        });

        const response = await request(app)
          .patch(`/api/tickets/${ticket.id}/status`)
          .send({ status: toStatus });

        expect(response.status).toBe(400);
        expect(response.body.error.code).toBe('INVALID_TRANSITION');
        expect(response.body.error.details.validNextStates).toEqual([]);

        const persisted = await Ticket.findById(ticket._id);
        expect(persisted.status).toBe('Closed');
      }
    );

    test.each(STATUSES.filter((status) => status !== 'Cancelled' && status !== 'Closed'))(
      'Cancelled -> %s is rejected',
      async (toStatus) => {
        const user = await createTestUser();
        const ticket = await createTicketAtStatus({
          status: 'Cancelled',
          createdBy: user._id,
        });

        const response = await request(app)
          .patch(`/api/tickets/${ticket.id}/status`)
          .send({ status: toStatus });

        expect(response.status).toBe(400);
        expect(response.body.error.code).toBe('INVALID_TRANSITION');
        expect(response.body.error.details.validNextStates).toEqual([]);

        const persisted = await Ticket.findById(ticket._id);
        expect(persisted.status).toBe('Cancelled');
      }
    );
  });

  describe('create ticket default status', () => {
    test('POST /api/tickets creates a ticket with status Open', async () => {
      const user = await createTestUser();

      const response = await request(app).post('/api/tickets').send({
        title: 'New support request',
        description: 'Something is broken',
        priority: 'High',
        createdBy: user.id,
      });

      expect(response.status).toBe(201);
      expect(response.body.ticket.status).toBe('Open');

      const persisted = await Ticket.findById(response.body.ticket.id);
      expect(persisted).not.toBeNull();
      expect(persisted.status).toBe('Open');
    });
  });
});
