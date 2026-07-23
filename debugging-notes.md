# Debugging Notes

Real issues encountered while building the Support Ticket Management System. Each entry follows the session workflow: what broke, how it was chased down, what AI contributed, what was manually verified, and the final fix.

---

## Issue 1

### Problem

The first `npm test` run hung and then failed every test with:

```
MongooseError: Operation `users.insertOne()` buffering timed out after 10000ms
```

No HTTP assertions ran — fixture creation in `tests/helpers.js` never reached the database.

### How I Investigated

- Confirmed `mongodb-memory-server` had started (tests eventually progressed past `beforeAll`, just slowly on first binary download).
- Noticed the stack trace pointed at `backend/node_modules/mongoose`, not root `mongoose`.
- Compared `tests/setup.js` (`require('mongoose')` from repo root) against how `backend/src/models/User.js` resolves its import — two separate `node_modules` trees in a nested layout.
- Verified `mongoose.connection.readyState` in setup was `1` (connected) while model operations still buffered, which is the classic symptom of two mongoose singletons.

### How AI Helped

- AI set up Jest, Supertest, and `mongodb-memory-server` scaffolding quickly.
- After the timeout failures, AI traced the dual-package issue and proposed requiring mongoose from `backend/node_modules/mongoose` in test setup so it matches the models Supertest exercises.

### What I Validated

- Re-ran `npm test` after the setup change — fixture inserts succeeded immediately.
- Full suite completed in ~9s (36/36 passing) instead of timing out per test.
- Confirmed tests still do not touch the real MongoDB instance (in-memory server only).

### Final Fix

`tests/setup.js` now connects the backend's mongoose instance:

```javascript
const mongoose = require('../backend/node_modules/mongoose');
```

---

## Issue 2

### Problem

Malformed ticket ids in route params (e.g. `GET /api/tickets/not-an-id`) returned **400** `VALIDATION_ERROR` from Zod's `ticketIdParamsSchema`, but `api-contract.md` and acceptance criteria expect **404** `NOT_FOUND` — same as a well-formed id with no matching document.

This inconsistency also meant the frontend could not treat "bad id" and "deleted ticket" the same way when closing the detail drawer.

### How I Investigated

- Walked ticket routes in `backend/src/routes/tickets.js` and saw `validate(ticketIdParamsSchema)` running before controllers.
- Hit the endpoint manually (and cross-checked acceptance criteria AC-E7/E8) — `abc` returned 400 with Zod's `"Invalid id format"` in `details`, not 404.
- Read `api-contract.md` error table: missing ticket → 404, not validation error on params.

### How AI Helped

- During a validation/error-handling audit, AI flagged the 400 vs 404 mismatch against the contract.
- AI added `backend/src/middleware/requireTicketId.js` to reject non–24-char-hex ids with `NOT_FOUND` before Zod param validation, removed `ticketIdParamsSchema` from routes, and stripped redundant `isValidObjectId` checks from controllers.

### What I Validated

- Malformed id → **404** `NOT_FOUND`.
- Valid id, no document → **404** `NOT_FOUND`.
- Integration tests for transitions and comments still pass with real ObjectIds.
- Frontend `TicketDetailPage` now closes the drawer and refetches the board on `NOT_FOUND` during load or mutation.

### Final Fix

Route-level `requireTicketId` middleware on all `/:id` ticket endpoints; param Zod schema removed. Controllers only handle "id format valid but document missing."

---

## Issue 3

### Problem

Frontend mutation handlers (`CreateTicketModal`, `TicketDetailPage`) called `onCreated?.(data.ticket)` and updated local state from `data.ticket` / `data.comment` without checking the response shape. A malformed 200 or proxy misconfiguration could silently pass `undefined` into the board or comment thread.

Separately, `CreateTicketModal` error handling could show both an inline `INVALID_USER` field error **and** a duplicate banner message when `details` was empty.

### How I Investigated

- Read catch blocks in `CreateTicketModal.jsx` and `TicketDetailPage.jsx` during the validation pass.
- Traced `INVALID_USER` responses — backend initially returned only `message`, no `details`, so the modal's `!err.details` branch always set `formError` even when a field error was already assigned.
- Grep for `data.ticket` / `data.comment` across `src/frontend/` to find unguarded success paths.

### How AI Helped

- AI added `src/frontend/src/utils/unwrapApi.js` (`unwrapTicket`, `unwrapComment`) to throw `ApiError` with code `INVALID_RESPONSE` when expected payload keys are missing.
- AI added `applyApiFormErrors` / `parseApiFormErrors` to centralize mapping of `VALIDATION_ERROR`, `INVALID_USER`, and banner vs field errors.
- AI enriched backend `assertUserExists()` to include `details[fieldName]` so frontend field mapping works consistently.

### What I Validated

- `npm run build` passes after refactors.
- Logic review: create/save/transition/comment paths now unwrap before updating state.
- `INVALID_USER` on create maps to `assignedTo` or `createdBy` without duplicate banner when field errors exist.

### Final Fix

- `unwrapTicket()` / `unwrapComment()` at all mutation success paths.
- Shared `parseApiFormErrors()` for form error display.
- Backend `INVALID_USER` responses include structured `details`.

---

## Issue 4

### Problem

`tests/tickets.validation.test.js` failed on the missing-title case after the state machine suite was fixed:

```
Expected: ArrayContaining [StringMatching /title/i]
Received: ["Required"]
```

The API behavior was correct; the test expectation was wrong.

### How I Investigated

- Inspected the failing assertion and the actual response body from Supertest.
- Compared against `validation/schemas.js` — when `title` is **omitted**, Zod's default missing-field message is `"Required"`; when `title` is **present but whitespace-only**, the custom `nonEmptyString` message is `"Title is required"`.
- Confirmed status **400**, `code: VALIDATION_ERROR`, and `details.title` were all correct — only the message substring assertion was wrong.

### How AI Helped

- AI read the failure output and identified the missing-vs-empty Zod message distinction.
- AI relaxed the assertion to check that `details.title` exists and is non-empty, rather than matching `/title/i`.

### What I Validated

- Re-ran `npm test` — 36/36 passing.
- Manually confirmed whitespace-only title still returns `"Title is required"` (different code path from omitted field).

### Final Fix

```javascript
expect(response.body.error.details).toHaveProperty('title');
expect(response.body.error.details.title.length).toBeGreaterThan(0);
```

---

## Issue 5 (adversarial probe — not a bug)

### Problem

During documentation, I deliberately probed two edge cases that often break ticket systems: posting a comment after the ticket was deleted, and concurrent status `PATCH`es on the same ticket.

### How I Investigated

- Spun up in-memory MongoDB and ran a one-off script against the Express app:
  - Create ticket → delete it → `POST /api/tickets/:id/comments` → got **404** `NOT_FOUND`.
  - Create ticket in `Open` → parallel `PATCH` to `In Progress` and `Cancelled` → both **200**; final DB status was `Cancelled` (last write wins).

### How AI Helped

- AI ran the adversarial script and confirmed both paths behave as designed under Core's last-write-wins assumption.

### What I Validated

- Comment-on-deleted-ticket is correctly rejected (no orphan comment, no 500).
- Concurrent legal transitions from the same state do not crash; MongoDB serializes writes and the last successful update wins — acceptable for Core per `requirements-analysis.md`, not a state-machine violation.

### Final Fix

No code change required. Documented here so we do not mistake intentional last-write-wins for a regression later. A production hardening pass would add optimistic locking or transition serialization.

---

## Related artifacts

- [test-results.md](test-results.md) — final green test run summary
- [test-strategy.md](test-strategy.md) — planned coverage and mandatory integration tier
