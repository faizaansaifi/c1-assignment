# Acceptance Criteria

Given/When/Then checklist derived from the assessment brief, `project-context.md`, and `requirements-analysis.md`. Each item is independently verifiable. Tick boxes as you go.

**Status strings:** use exact labels from project-context, including `In Progress` (with a space).  
**Field names:** `createdBy`, `assignedTo` (user ids) in API JSON.

---

## Core

- [ ] **AC-1 — Seeded users & picker**  
  Given users exist in the database via the seed script, when I open the application, then I can select any seeded user from a picker by name, and there is no UI or API to create, edit, or delete users.

- [ ] **AC-2 — Create tickets**  
  Given a user is selected in the picker, when I submit a new ticket with title, description, and priority (and optionally an assignee), then the ticket is saved with `status` **Open**, `createdBy` set to the selected user, and it appears on the board in the Open column.

- [ ] **AC-3 — Kanban board**  
  Given tickets exist in multiple statuses, when I load the board, then I see exactly five columns (`Open`, `In Progress`, `Resolved`, `Closed`, `Cancelled`) and each ticket card appears only in the column matching its current status.

- [ ] **AC-4 — Ticket detail & field updates**  
  Given I open a ticket's detail view, when I view or edit title, description, priority, or assignee and save, then those fields update in the database and the ticket's `status` is unchanged by the field-update operation.

- [ ] **AC-5 — Status state machine (legal transitions)**  
  Given a ticket in a non-terminal status, when I request each legal transition (`Open`→`In Progress`, `In Progress`→`Resolved`, `Resolved`→`Closed`, `Open`→`Cancelled`, `In Progress`→`Cancelled`), then the backend accepts it, persists the new status, and the ticket moves to the correct board column.

- [ ] **AC-6 — Status state machine (illegal transitions rejected)**  
  Given a ticket in any status, when I request a transition that is **not** in the allowed list (including a same-status no-op or any change from `Closed` or `Cancelled`), then the backend returns **400** with a clear error, the database status is unchanged, and the response indicates the valid next states where applicable.

- [ ] **AC-7 — Comments**  
  Given a ticket exists (including in `Closed` or `Cancelled` status), when I add a comment with a non-empty message as a selected user, then the comment is saved with correct `ticketId` and `createdBy`, appears in the thread oldest-first with author and timestamp, and the input clears without a full page reload.

- [ ] **AC-8 — Search**  
  Given multiple tickets with distinct titles and descriptions, when I enter a keyword that appears in a ticket's title or description, then only matching tickets are shown on the board.

- [ ] **AC-9 — Status filter**  
  Given tickets across several statuses, when I select one or more status filters, then only tickets with those statuses are shown; when search is also active, results match **both** conditions; when all status filters are cleared, tickets in all statuses are visible (still subject to any active search).

- [ ] **AC-10 — Backend validation & persistence**  
  Given invalid write requests (e.g. empty title, invalid priority, unknown user id, empty comment message), when the API processes them, then it returns **400** with a consistent error shape and field-level detail where appropriate; and given the server is restarted after seeding, when I reload the app, then all seeded and user-created data is still present in MongoDB (not held only in memory).

- [ ] **AC-11 — Backend integration tests**  
  Given the Jest + Supertest suite runs against the API, when state machine and status-endpoint tests execute, then all five legal transitions pass, illegal transitions (including same-state) are rejected, a valid status change persists in the database, an invalid change leaves the database unchanged, and a status update on a non-existent ticket returns **404**.

---

## Validation

- [ ] **AC-V1** — Given I `POST /api/tickets` with an empty `title`, when the API responds, then status is **400** and the response includes a field-level error for `title`.

- [ ] **AC-V2** — Given I `POST /api/tickets` with a whitespace-only `title` (e.g. `"   "`), when the API responds, then status is **400** (treated as empty after trim).

- [ ] **AC-V3** — Given I `POST /api/tickets` with an empty `description`, when the API responds, then status is **400** and the response includes a field-level error for `description`.

- [ ] **AC-V4** — Given I `POST /api/tickets` with a missing `priority`, when the API responds, then status is **400**.

- [ ] **AC-V5** — Given I `POST /api/tickets` with `priority: "Urgent"` (or any value outside the allowed enum), when the API responds, then status is **400** with a validation error.

- [ ] **AC-V6** — Given I `POST /api/tickets` with a non-existent `createdBy` user id, when the API responds, then status is **400** with code `INVALID_USER`.

- [ ] **AC-V7** — Given I `POST /api/tickets` with a non-existent `assignedTo` user id, when the API responds, then status is **400** with code `INVALID_USER`.

- [ ] **AC-V8** — Given I `POST /api/tickets` with a `status` field in the body, when the API processes the request, then the created ticket's `status` is **`Open`** regardless of the client value (or the request is rejected — behavior must be documented and consistent).

- [ ] **AC-V9** — Given I `PATCH /api/tickets/:id` with an empty `title`, when the API responds, then status is **400**.

- [ ] **AC-V10** — Given I `PATCH /api/tickets/:id` with a `status` field in the body, when the API processes it, then `status` is **not** changed (status must use the dedicated status endpoint).

- [ ] **AC-V11** — Given I `POST /api/tickets/:id/comments` with an empty `message`, when the API responds, then status is **400** with a validation error.

- [ ] **AC-V12** — Given I `POST /api/tickets/:id/comments` with a whitespace-only `message`, when the API responds, then status is **400** (treated as empty after trim).

- [ ] **AC-V13** — Given I `POST /api/tickets/:id/comments` with a non-existent `createdBy` user id, when the API responds, then status is **400** with code `INVALID_USER`.

- [ ] **AC-V14** — Given no user is selected in the UI, when I attempt to create a ticket or post a comment, then the UI blocks submission with a clear message (client-side guard in addition to server validation).

- [ ] **AC-V15** — Given I `PATCH /api/tickets/:id/status` with a `status` value that is not one of the five known statuses, when the API responds, then status is **400** with a validation error (before transition logic runs).

---

## Error Handling

- [ ] **AC-E1** — Given a ticket in `Open` status, when I `PATCH` status to `Closed`, then the API returns **400** with code `INVALID_TRANSITION` and a clear message naming the invalid `Open` → `Closed` transition.

- [ ] **AC-E2** — Given an invalid status transition, when the API responds, then status is **400** (not 422 or 500) and `error.details` includes `currentStatus`, `requestedStatus`, and `validNextStates`.

- [ ] **AC-E3** — Given a ticket in `Open` status, when an invalid transition is rejected, then `details.validNextStates` contains exactly `In Progress` and `Cancelled`.

- [ ] **AC-E4** — Given a ticket in `Closed` status, when I `PATCH` status to any value, then the API returns **400** and `details.validNextStates` is an empty array.

- [ ] **AC-E5** — Given a ticket in `Cancelled` status, when I `PATCH` status to `Open`, then the API returns **400** and the ticket status in the database is unchanged.

- [ ] **AC-E6** — Given a ticket in `In Progress`, when I `PATCH` status to `In Progress` (same state), then the API returns **400** and the database status is unchanged.

- [ ] **AC-E7** — Given a non-existent ticket id, when I `PATCH /api/tickets/:id/status`, then the API returns **404** with code `NOT_FOUND`.

- [ ] **AC-E8** — Given a non-existent ticket id, when I `GET /api/tickets/:id`, then the API returns **404**.

- [ ] **AC-E9** — Given a non-existent ticket id, when I `POST /api/tickets/:id/comments`, then the API returns **404**.

- [ ] **AC-E10** — Given an invalid transition, when the UI receives the **400** response, then an inline error is shown in the detail panel with the server message (not a generic "something went wrong").

- [ ] **AC-E11** — Given the backend is unreachable, when the board loads, then a distinct network-error message is shown (separate styling/copy from validation or transition errors).

- [ ] **AC-E12** — Given a search or filter that matches no tickets, when the board renders, then an empty state is shown (not an error response and not a crash).

- [ ] **AC-E13** — Given any non-2xx API response, when the client parses it, then the body matches the consistent envelope `{ error: { code, message, details? } }`.

---

## Testing

- [ ] **AC-T1** — Given the state machine test suite runs, when all cases execute, then every legal transition (`Open`→`In Progress`, `Open`→`Cancelled`, `In Progress`→`Resolved`, `In Progress`→`Cancelled`, `Resolved`→`Closed`) passes.

- [ ] **AC-T2** — Given the state machine test suite runs, when illegal transitions are tested (including same-state and terminal-state attempts), then all are rejected.

- [ ] **AC-T3** — Given an integration test seeds a ticket in `Open` status, when `PATCH` status to `In Progress` succeeds, then a subsequent database read shows `In Progress`.

- [ ] **AC-T4** — Given an integration test with a ticket in `In Progress`, when `PATCH` status to `Closed` is attempted, then the response is **400** and the database status remains `In Progress`.

- [ ] **AC-T5** — Given an integration test, when `PATCH` status on a non-existent id, then the response is **404**.

- [ ] **AC-T6** — Given ticket-creation validation tests run, when missing title, invalid priority, and invalid assignee are submitted, then each returns **400** with the expected error code/shape.

- [ ] **AC-T7** — Given comment validation tests run, when empty message and invalid `createdBy` are submitted, then each returns **400**.

- [ ] **AC-T8** — Given `npm test` (or the documented equivalent) is run from the repo root on a machine with MongoDB available, then all tests pass without manual intervention beyond documented setup.

- [ ] **AC-T9** — Given integration tests run, when they complete, then they use an isolated or dedicated test database (documented in `test-strategy.md`) and do not require wiping production seed data manually.

---

## Documentation

- [ ] **AC-D1** — Given a clean clone of the repo on a fresh machine with Node.js and MongoDB available, when I follow the README setup steps in order, then I can install dependencies, configure env, seed the database, start frontend and backend, and load the board with seeded data.

- [ ] **AC-D2** — Given the README, when I look for environment variables, then `MONGODB_URI`, `PORT`, and `VITE_API_BASE_URL` are documented and a committed `.env.example` is present with placeholder values only (no secrets).

- [ ] **AC-D3** — Given `api-contract.md`, when I look up any implemented endpoint, then method, path, request body, success response, and error responses are documented.

- [ ] **AC-D4** — Given the README, when I look for test instructions, then `npm test` (or equivalent) is documented with a note on MongoDB requirements for integration tests.

- [ ] **AC-D5** — Given the README, when I look for state machine documentation, then all legal transitions are listed, terminal states are noted, and the dedicated status endpoint is explained.

- [ ] **AC-D6** — Given `database/setup-notes.md`, when I need to run MongoDB locally, then setup instructions (install or Docker) are sufficient to get a running instance without guesswork.

- [ ] **AC-D7** — Given `data-model.md`, when I review entity definitions, then `User`, `Ticket`, and `Comment` fields match `project-context.md` canonical names.

- [ ] **AC-D8** — Given the README run instructions, when verified from a clean clone by someone other than the author (or in a fresh directory), then the documented steps work without undeclared manual fixes.
