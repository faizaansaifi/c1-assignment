const { z } = require('zod');
const { STATUSES } = require('../domain/ticketStateMachine');

const objectIdSchema = z
  .string()
  .regex(/^[a-f\d]{24}$/i, 'Invalid id format');

const prioritySchema = z.enum(['Low', 'Medium', 'High'], {
  errorMap: () => ({ message: 'Priority must be Low, Medium, or High' }),
});

const statusSchema = z.enum(STATUSES, {
  errorMap: () => ({
    message: `Status must be one of: ${STATUSES.join(', ')}`,
  }),
});

const nonEmptyString = (label, max) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} cannot exceed ${max} characters`);

const listTicketsQuerySchema = z.object({
  query: z
    .object({
      q: z.string().optional(),
      status: z.union([z.string(), z.array(z.string())]).optional(),
    })
    .transform((query) => {
      const q = query.q?.trim() || undefined;
      let statuses = [];

      if (query.status) {
        const raw = Array.isArray(query.status) ? query.status : [query.status];
        statuses = raw
          .flatMap((value) => value.split(','))
          .map((value) => value.trim())
          .filter(Boolean);
      }

      return { q, status: statuses };
    })
    .pipe(
      z.object({
        q: z.string().optional(),
        status: z.array(statusSchema).default([]),
      })
    ),
});

const createTicketBodySchema = z.object({
  body: z
    .record(z.unknown())
    .superRefine((body, ctx) => {
      if (Object.prototype.hasOwnProperty.call(body, 'status')) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'status is not allowed on create. New tickets always start as Open.',
          path: ['status'],
        });
      }
    })
    .pipe(
      z
        .object({
          title: nonEmptyString('Title', 200),
          description: nonEmptyString('Description', 5000),
          priority: prioritySchema,
          createdBy: objectIdSchema,
          assignedTo: objectIdSchema.nullable().optional(),
        })
        .strict()
    ),
});

const updateTicketBodySchema = z.object({
  body: z
    .object({
      title: nonEmptyString('Title', 200).optional(),
      description: nonEmptyString('Description', 5000).optional(),
      priority: prioritySchema.optional(),
      assignedTo: objectIdSchema.nullable().optional(),
    })
    .strict()
    .superRefine((body, ctx) => {
      if (Object.keys(body).length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'At least one field is required',
          path: [],
        });
      }
    }),
});

const forbiddenStatusBodySchema = z.object({
  body: z.record(z.unknown()).superRefine((body, ctx) => {
    if (Object.prototype.hasOwnProperty.call(body, 'status')) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Status cannot be updated on this endpoint. Use PATCH /api/tickets/:id/status.',
        path: ['status'],
      });
    }
  }),
});

const transitionStatusBodySchema = z.object({
  body: z
    .object({
      status: statusSchema,
    })
    .strict(),
});

const createCommentBodySchema = z.object({
  body: z
    .object({
      message: nonEmptyString('Message', 2000),
      createdBy: objectIdSchema,
    })
    .strict(),
});

module.exports = {
  listTicketsQuerySchema,
  createTicketBodySchema,
  updateTicketBodySchema,
  forbiddenStatusBodySchema,
  transitionStatusBodySchema,
  createCommentBodySchema,
  statusSchema,
};
