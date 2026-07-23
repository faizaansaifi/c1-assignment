# Design Notes

High-level design decisions for the Support Ticket Management System (Core scope). Authoritative contracts: [project-context.md](tool-specific/other-tool-workflow/project-context.md), [api-contract.md](api-contract.md), [data-model.md](data-model.md), [ui-flow.md](ui-flow.md).

---

## Architecture Overview

Three-tier monorepo: React SPA talks to an Express REST API, which persists to MongoDB via Mongoose. No auth layer in Core — the user picker supplies `createdBy` on writes.

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         Browser (React + Vite)                          │
│  src/frontend/                                                          │
│    Board · Detail drawer · Create modal · User picker                   │
│    Reads validNextStates from API — no local transition table           │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │  HTTP/JSON  (VITE_API_BASE_URL)
                                │  GET/POST/PATCH  /api/*
                                ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                      Express API (Node.js)                              │
│  src/backend/                                                           │
│    routes/        → thin HTTP adapters                                    │
│    services/      → business logic, orchestration                       │
│    domain/        → pure domain rules (state machine)                     │
│    models/        → Mongoose schemas                                      │
│    middleware/    → errors, validation                                  │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │  Mongoose driver
                                │  MONGODB_URI
                                ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                         MongoDB                                         │
│  collections: users · tickets · comments                                │
│  seed: database/seed-data/                                              │
└─────────────────────────────────────────────────────────────────────────┘
```

**Request flow (status change — the critical path):**

```
React detail drawer
  → PATCH /api/tickets/:id/status  { status }
    → routes/tickets.js (parse + validate shape)
      → services/ticketService.transitionStatus()
        → load ticket from DB (current status)
        → domain/ticketStateMachine.isValidTransition(from, to)
        → if invalid: throw AppError(INVALID_TRANSITION)
        → if valid: save + return ticket + validNextStates
```

**Repository layout:**

| Path | Role |
|------|------|
| `src/frontend/` | React UI |
| `src/backend/` | Express API |
| `database/seed-data/` | Seed scripts |
| `tests/` | Jest + Supertest integration tests |

---

## Frontend Design

**Stack:** React 18+, Vite, fetch (or thin `api/` wrapper). No global state library required for Core — React context for selected user + `useState`/`useEffect` for board data is sufficient.

**Structure:**

```
src/frontend/src/
  api/           client.js — fetch helpers per endpoint
  context/       UserContext.jsx — selected user from picker
  components/
    Board.jsx
    StatusColumn.jsx
    TicketCard.jsx
    TicketDetailPanel.jsx
    CreateTicketModal.jsx
    SearchBar.jsx
    StatusFilter.jsx
    UserPicker.jsx
    ErrorBanner.jsx
  App.jsx
  main.jsx
```

**Key decisions:**

| Decision | Rationale |
|----------|-----------|
| Single page, overlay UX | Board stays mounted; detail drawer + create modal preserve context ([ui-flow.md](ui-flow.md)) |
| Kanban columns client-side | One `GET /api/tickets` call; group by `status` in JS |
| Debounced search (~300ms) | Reduces API churn while typing |
| `validNextStates` drives status UI | Backend is single source of truth; no `TRANSITIONS` constant in frontend |
| User picker in header | Shared `createdBy` for create ticket + add comment |
| Distinct error surfaces | Network banner (global) vs inline field errors vs transition alert (detail only) |

**Data fetching:** On mount — `GET /api/users`, `GET /api/tickets`. On search/filter change — refetch tickets with `q` and `status` params. On drawer open — `GET /api/tickets/:id` (includes comments + `validNextStates`). Mutations refetch or patch local state after success.

**Dev proxy:** Vite dev server proxies `/api` → `http://localhost:3001` (or use `VITE_API_BASE_URL` directly).

---

## Backend Design

**Stack:** Node.js, Express, Mongoose. Validation via a schema library (Zod, Joi, or express-validator) at the route boundary.

**Structure:**

```
src/backend/
  index.js              entry — connect MongoDB, listen
  app.js                Express app, middleware, route mounting
  domain/
    ticketStateMachine.js   ★ pure status transition rules (no Express/Mongoose)
  models/
    User.js
    Ticket.js
    Comment.js
  services/
    ticketService.js    create, list, getById, updateFields, transitionStatus
    commentService.js
    userService.js
  routes/
    users.js
    tickets.js          includes PATCH /:id/status
    comments.js         or nested under tickets router
  middleware/
    errorHandler.js
    validate.js         optional wrapper
  errors/
    AppError.js         typed errors with code + statusCode
```

### State machine — single module, no duplication

All ticket status transition rules live in **one pure module**:

**`src/backend/domain/ticketStateMachine.js`**

```javascript
// Exported API (no side effects, no DB, no Express)
const STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed', 'Cancelled'];

function isValidTransition(fromStatus, toStatus) { /* ... */ }
function validNextStates(fromStatus) { /* ... */ }

module.exports = { STATUSES, isValidTransition, validNextStates };
```

**Who imports it:**

| Consumer | Usage |
|----------|--------|
| `services/ticketService.js` | `transitionStatus()` calls `isValidTransition` before save; attaches `validNextStates` to responses |
| `routes/tickets.js` | Does **not** embed transition logic — delegates to service |
| `tests/` | Unit/integration tests import directly for full transition matrix |

**Who does NOT contain transition logic:**

- Route handlers (controllers) — parse request, call service, map errors to HTTP
- Mongoose schemas — `status` enum validates known strings, not legal *transitions*
- Frontend — reads `validNextStates` from API only

**Status update route** (`PATCH /api/tickets/:id/status`):

1. Validate request body shape (`status` required, known enum).
2. Load ticket from DB (404 if missing).
3. Read `currentStatus` from document.
4. `if (!isValidTransition(currentStatus, requestedStatus))` → throw `INVALID_TRANSITION` with `details`.
5. Update `status`, `updatedAt`; save.
6. Return ticket JSON + `validNextStates: validNextStates(newStatus)`.

**Field update route** (`PATCH /api/tickets/:id`) — explicitly rejects or strips `status` so the machine cannot be bypassed.

### Layer responsibilities

| Layer | Responsibility |
|-------|----------------|
| **Routes** | HTTP concerns — params, status codes, call service |
| **Services** | Business orchestration — referential checks, call domain + models |
| **Domain** | Pure rules — state machine only |
| **Models** | Persistence shape, indexes, enums |
| **Middleware** | Centralized error JSON envelope |

### API surface

See [api-contract.md](api-contract.md). Error envelope on all non-2xx:

```json
{ "error": { "code": "...", "message": "...", "details": {} } }
```

---

## Database Design

MongoDB with three collections. Full field definitions, indexes, and examples in [data-model.md](data-model.md).

| Collection | Purpose | Key references |
|------------|---------|----------------|
| `users` | Seeded staff | — |
| `tickets` | Support issues | `createdBy` → User, `assignedTo` → User (optional) |
| `comments` | Ticket threads | `ticketId` → Ticket, `createdBy` → User |

**ID strategy:** MongoDB `_id` (`ObjectId`) exposed as string `id` in JSON via `toJSON` transform.

**Indexes (summary):**

| Collection | Index | Why |
|----------|-------|-----|
| `tickets` | `{ status: 1 }` | Status filter + kanban grouping |
| `tickets` | text on `title`, `description` | Keyword search (`q` param) |
| `tickets` | `{ createdAt: -1 }` | Default list sort |
| `comments` | `{ ticketId: 1, createdAt: 1 }` | Comments per ticket, oldest first |

**Referential integrity:** Application-enforced on write (Mongoose does not FK-check). Unknown `createdBy` / `assignedTo` → 400 `INVALID_USER`; missing ticket on comment → 404.

**Seeding:** `database/seed-data/` — minimum 3 users, tickets in all five statuses, sample comments. Data must survive backend restart.

---

## Validation Strategy

**Principle:** Every write is validated on the server. Frontend checks are UX-only (block empty submits, immediate feedback). The API is the source of truth.

### Backend layers (as implemented)

| Layer | Location | Responsibility |
|-------|----------|----------------|
| **Route middleware** | `backend/src/middleware/validate.js` + `validation/schemas.js` | Zod schemas at the HTTP boundary — shape, required fields, enums, trim whitespace, forbid `status` on create/field-update routes |
| **Ticket id guard** | `backend/src/middleware/requireTicketId.js` | Malformed `:id` route params → **404** `NOT_FOUND` (same as missing ticket) |
| **Domain** | `backend/src/domain/ticketStateMachine.js` | `canTransition(from, to)` on `PATCH /api/tickets/:id/status` |
| **Controller** | `backend/src/controllers/ticketController.js` | Referential integrity via `assertUserExists()` before save |
| **Mongoose** | `backend/src/models/*.js` | Schema enums, maxlength — second line of defense |

### Rules by endpoint

| Endpoint | Validated inputs |
|----------|------------------|
| `GET /api/tickets` | Optional `q` (trimmed, ignored if empty); `status` query values must be known enums (invalid values → 400) |
| `POST /api/tickets` | Non-empty `title`, `description`; `priority` enum; `createdBy` ObjectId + user exists; optional `assignedTo` ObjectId + user exists if set; **forbid** `status` in body |
| `GET /api/tickets/:id` | `:id` must be 24-char hex ObjectId (else 404); ticket must exist (404) |
| `PATCH /api/tickets/:id` | `:id` as above; at least one field; non-empty strings if provided; `priority` enum; `assignedTo` user exists if non-null; **forbid** `status` |
| `PATCH /api/tickets/:id/status` | `:id` as above; `status` required and known enum; transition via `canTransition()` |
| `POST /api/tickets/:id/comments` | `:id` as above; non-empty `message`; `createdBy` ObjectId + user exists; ticket must exist (404) |

### Whitespace and empty values

`title`, `description`, and `message` are trimmed by Zod before length checks. Whitespace-only strings fail as empty → 400 `VALIDATION_ERROR`.

`assignedTo` may be `null` (unassigned). Empty string is rejected by the ObjectId schema.

### Error shape for validation

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": {
      "title": ["Title is required"]
    }
  }
}
```

Field keys map to request body fields. Issues with no path (e.g. empty PATCH body) use `_form`.

`INVALID_USER` also includes structured `details`:

```json
{
  "error": {
    "code": "INVALID_USER",
    "message": "User not found for assignedTo",
    "details": {
      "assignedTo": ["User not found for assignedTo"]
    }
  }
}
```

### Frontend (as implemented)

| Surface | Validation / guards |
|---------|---------------------|
| **User picker** | Create ticket and post comment disabled when no user selected; header hint shown |
| **Create modal** | Client-side guard for missing `createdBy`; server errors via `applyApiFormErrors()` → inline field errors + banner when needed |
| **Detail drawer** | Save/comment use `parseApiFormErrors()`; `INVALID_USER` mapped to `assignedTo` or `createdBy` |
| **Response shape** | `unwrapTicket()` / `unwrapComment()` throw if success response is missing expected payload |
| **Assignee dropdown** | `getUsers()` failure surfaces inline hint (create modal + detail drawer); board `UserPicker` shows error under select |

Shared helpers: `src/frontend/src/utils/mapFieldErrors.js`, `applyApiFormErrors.js`, `unwrapApi.js`.

---

## Error Handling Strategy

### Typed application errors

`backend/src/errors/AppError.js` carries `code`, `message`, `statusCode`, and optional `details`. Controllers and validation middleware throw `AppError`; `backend/src/middleware/errorHandler.js` serializes all errors to a consistent JSON envelope.

| Code | HTTP | When |
|------|------|------|
| `VALIDATION_ERROR` | 400 | Zod schema failure, malformed JSON body, Mongoose document validation |
| `INVALID_USER` | 400 | Unknown `createdBy` or `assignedTo` (includes `details` keyed by field name) |
| `INVALID_TRANSITION` | 400 | `canTransition()` rejection — status never written |
| `NOT_FOUND` | 404 | Missing ticket, or malformed `:id` on ticket routes |
| `INTERNAL_ERROR` | 500 | Unhandled — logged server-side, generic message to client |

### Error envelope (all non-2xx)

```json
{ "error": { "code": "...", "message": "...", "details": {} } }
```

`details` is omitted when empty.

### Transition errors

`INVALID_TRANSITION` always includes structured `details`:

```json
{
  "currentStatus": "Closed",
  "requestedStatus": "In Progress",
  "validNextStates": []
}
```

The database status is **never** updated on rejection. The detail drawer refetches the ticket after `INVALID_TRANSITION` to resync `validNextStates`.

### Additional server handling

- **Malformed JSON** (`entity.parse.failed`) → 400 `VALIDATION_ERROR`
- **Mongoose `CastError`** on `_id` / `id` → 404 `NOT_FOUND`
- **Network / fetch failures** on the client → `ApiError` with `code: 'NETWORK_ERROR'`, `status: 0`

### Frontend mapping (as implemented)

| Error type | UI surface |
|------------|------------|
| Network failure (`NETWORK_ERROR`) | Global `ErrorBanner` on board with Retry; form banner on create/save when applicable |
| `VALIDATION_ERROR` | Inline under form fields via `mapFieldErrors(details)`; `_form` issues → banner |
| `INVALID_USER` | Inline on `createdBy` or `assignedTo` (from `details` or message parsing) |
| `INVALID_TRANSITION` | Inline alert under status control; ticket refetched to refresh dropdown |
| `NOT_FOUND` | Detail drawer closes and board refetches (ticket deleted or bad id while open) |
| `INVALID_RESPONSE` | Thrown by `unwrapTicket` / `unwrapComment` when success body is malformed |
| 500 / unhandled | Generic message in the relevant surface (banner, save message, or comment error) |

### Logging

Unexpected errors are logged with `console.error('[error]', err)` in `errorHandler`. Stack traces and driver messages are never returned in API responses.

---

## Testing Strategy Link

Test planning, coverage targets, and DB isolation approach will be documented in **[test-strategy.md](test-strategy.md)** (Phase 4).

At a high level, Core requires:

- **State machine tests** — import `src/backend/domain/ticketStateMachine.js` directly; cover all legal and illegal transitions.
- **Integration tests** — Jest + Supertest against the Express app; status endpoint persistence and 404/400 paths.
- **Validation tests** — create ticket and comment negative cases.

See `test-strategy.md` for the full matrix, test database setup, and run instructions. Results recorded in `test-results.md` after execution.
