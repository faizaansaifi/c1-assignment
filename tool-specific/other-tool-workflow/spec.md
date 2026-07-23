# Spec — Core Scope

> **Scope:** Core features only. Stretch features are explicitly out of scope for this document.  
> **Authority:** If this spec conflicts with [project-context.md](./project-context.md), project-context wins — flag the conflict before implementing.

---

## 1. Purpose

Deliver a working internal **Support Ticket Management System** that lets staff create tickets, update ticket details, add comments, search and filter tickets, and advance tickets through a **backend-enforced** status lifecycle. Data persists in **MongoDB** and survives server restarts.

---

## 2. In scope (Core)

| Area | Core capability |
|------|-----------------|
| Users | Seeded in database; selectable via UI picker; **no** user-management UI or API |
| Tickets | Create, list, view detail, update fields (not status via field update) |
| Status | Change only via dedicated transition logic; state machine enforced on server |
| Comments | List (oldest first) and create on existing tickets |
| Board UI | Kanban-style columns — one per status |
| Search | Keyword match on ticket `title` and `description` |
| Filter | Filter ticket list by one or more `status` values |
| Validation | All write endpoints validated on the backend |
| Persistence | MongoDB + Mongoose; seed script for demo data |
| Tests | Jest + Supertest integration tests (state machine + critical API paths) |
| Docs | README setup, `.env.example`, API contract |

## 3. Out of scope (Stretch — not in this spec)

Do not implement unless added in a later spec amendment:

- Authentication / login / sessions
- User CRUD (create, edit, delete users)
- Drag-and-drop between columns
- Ticket delete / comment edit / comment delete
- Pagination, sorting UI, audit history
- Email notifications, file attachments
- Role-based permissions beyond displaying `role` on seeded users
- Frontend unit/E2E test suites (backend integration tests are in Core)

---

## 4. Functional requirements

### 4.1 Users (seeded only)

- **FR-U1:** Database contains a fixed set of users loaded via a seed script (`database/seed-data/`).
- **FR-U2:** `GET /api/users` (or equivalent) returns all seeded users for the frontend picker.
- **FR-U3:** UI exposes a **user picker**; the selected user's `id` is sent as `createdBy` when creating tickets and comments.
- **FR-U4:** If no user is selected, the UI blocks create-ticket and add-comment actions with a clear message.
- **FR-U5:** No API endpoints or UI for creating, updating, or deleting users.

### 4.2 Tickets — create & defaults

- **FR-T1:** User can create a ticket with `title`, `description`, `priority`, and optional `assignedTo` (user `id`).
- **FR-T2:** On create, server sets `status` to **`Open`**, `createdBy` from request, `createdAt` and `updatedAt` to current time.
- **FR-T3:** New ticket appears on the board in the **Open** column after successful create.

### 4.3 Tickets — list, search, filter

- **FR-T4:** User can view all tickets on a kanban board with **exactly five columns:** `Open`, `In Progress`, `Resolved`, `Closed`, `Cancelled`.
- **FR-T5:** Each ticket card appears **only** in the column matching its current `status`.
- **FR-T6:** Card displays at minimum: ticket `id` (or short form), `title`, `priority`, and assignee indicator (name/initials or unassigned).
- **FR-T7:** **Search:** case-insensitive keyword match against `title` and `description` (server-side or client-side — prefer server-side query param on list endpoint).
- **FR-T8:** **Filter:** user can select one or more statuses; only matching tickets are shown.
- **FR-T9:** When both search and status filter are active, results satisfy **both** (AND logic).
- **FR-T10:** Clearing status filters shows tickets in all statuses (still subject to active search).

### 4.4 Tickets — detail & field update

- **FR-T11:** Clicking a card opens a detail view showing: `title`, `description`, `priority`, `status`, assignee, creator name, `createdAt`, `updatedAt`.
- **FR-T12:** User can edit `title`, `description`, `priority`, and `assignedTo` from the detail view and save.
- **FR-T13:** Field update **must not** change `status` (status changes use a separate code path / endpoint).
- **FR-T14:** Field updates are permitted even when ticket is in a terminal status (`Closed` or `Cancelled`).

### 4.5 Tickets — status transitions (state machine)

**This is the hardest and most important piece of the exercise.**

- **FR-T15:** Status changes only through a dedicated status-update operation (e.g. `PATCH /api/tickets/:id/status`), not via general field PATCH.
- **FR-T16:** Allowed transitions (and only these):

  | From | To |
  |------|-----|
  | `Open` | `In Progress` |
  | `In Progress` | `Resolved` |
  | `Resolved` | `Closed` |
  | `Open` | `Cancelled` |
  | `In Progress` | `Cancelled` |

- **FR-T17:** `Closed` and `Cancelled` are terminal — no further transitions.
- **FR-T18:** Any other transition (including same-status no-op) is **rejected** by the backend with HTTP **400** and a clear error naming the invalid `from` → `to` pair.
- **FR-T19:** Detail view status control shows only **valid next states** for the ticket's current status (derived from the same rules as the backend — ideally returned by the API as `validNextStates`).
- **FR-T20:** After a legal transition, the ticket moves to the correct board column without a full page reload.

### 4.6 Comments

- **FR-C1:** Detail view lists all comments for the ticket, **oldest first**, showing author name and `createdAt`.
- **FR-C2:** User can add a comment with non-empty `message`; server sets `ticketId`, `createdBy`, `createdAt`.
- **FR-C3:** Comments are create-only (no edit/delete in Core).
- **FR-C4:** Comments can be added on tickets in **any** status, including `Closed` and `Cancelled`.
- **FR-C5:** After successful post, input clears and new comment appears in the thread without full page reload.

---

## 5. Data model (canonical fields)

See [project-context.md](./project-context.md). Mongoose schemas must expose these fields (MongoDB `_id` may map to `id` in JSON responses).

### User
`id`, `name`, `email`, `role`

### Ticket
`id`, `title`, `description`, `priority`, `status`, `assignedTo`, `createdBy`, `createdAt`, `updatedAt`

### Comment
`id`, `ticketId`, `message`, `createdBy`, `createdAt`

### Assumptions (Core — document if changed)

| Item | Assumption |
|------|------------|
| `priority` values | `Low`, `Medium`, `High` (backend enum validation) |
| `assignedTo` | Optional — may be unset/null when ticket is unassigned |
| Status filter | Multi-select |
| Re-open tickets | Not allowed (not in state machine) |

---

## 6. Technical architecture

### 6.1 Stack

| Layer | Technology |
|-------|------------|
| Frontend | React + Vite |
| Backend | Node.js + Express |
| Database | MongoDB + Mongoose |
| Backend tests | Jest + Supertest |

### 6.2 Repository layout

```
src/frontend/          React (Vite) app
src/backend/           Express API, state machine module, Mongoose models
database/seed-data/    Seed scripts / JSON fixtures
database/setup-notes.md
tests/                 Jest + Supertest integration tests
```

### 6.3 Backend structure (recommended)

```
src/backend/
  app.js                 Express app + middleware
  index.js               Server entry, MongoDB connect
  models/                User, Ticket, Comment (Mongoose)
  routes/                tickets, comments, users
  services/              Business logic
  state-machine/         Pure ticket status module (no Express imports)
  middleware/            Error handler, validation
  validation/            Request schemas (e.g. express-validator or Joi/Zod)
```

**State machine module** must be pure functions importable by routes and tests without framework coupling:

```javascript
isValidTransition(fromStatus, toStatus) → boolean
validNextStates(fromStatus) → string[]
```

### 6.4 API surface (Core minimum)

| Method | Path | Purpose |
|--------|------|---------|
| `GET` | `/api/health` | Health check (optional but useful) |
| `GET` | `/api/users` | List seeded users for picker |
| `GET` | `/api/tickets` | List tickets; query: `search`, `status` (repeatable or comma-separated) |
| `POST` | `/api/tickets` | Create ticket |
| `GET` | `/api/tickets/:id` | Ticket detail (include resolved user names if practical) |
| `PATCH` | `/api/tickets/:id` | Update fields — **reject `status` in body** |
| `PATCH` | `/api/tickets/:id/status` | Status transition only |
| `GET` | `/api/tickets/:id/comments` | List comments, oldest first |
| `POST` | `/api/tickets/:id/comments` | Add comment |

Base URL: `http://localhost:3001/api` (configurable via `PORT`).

### 6.5 Error response shape (Core)

All non-2xx responses use a consistent JSON envelope:

```json
{
  "error": {
    "code": "STRING_CODE",
    "message": "Human-readable message",
    "details": {}
  }
}
```

| Code | HTTP | When |
|------|------|------|
| `VALIDATION_ERROR` | 400 | Invalid request body / query |
| `INVALID_USER` | 400 | `createdBy` or `assignedTo` references unknown user |
| `INVALID_TRANSITION` | 400 | Illegal status transition |
| `NOT_FOUND` | 404 | Ticket or comment parent not found |

Invalid transition `details` should include: `currentStatus`, `requestedStatus`, `validNextStates`.

### 6.6 Frontend structure (recommended)

```
src/frontend/
  src/
    components/       Board, StatusColumn, TicketCard, TicketDetailPanel,
                        SearchBar, StatusFilter, CreateTicketForm, UserPicker
    api/                Fetch wrappers for REST endpoints
    context/            Selected user context
    App.jsx
    main.jsx
```

- Dev proxy or `VITE_API_BASE_URL` for API calls.
- Server state may use fetch + React state or a light data library — keep Core simple.

### 6.7 Environment

| Variable | Purpose |
|----------|---------|
| `PORT` | Backend port (default `3001`) |
| `MONGODB_URI` | MongoDB connection string |
| `VITE_API_BASE_URL` | Frontend API base (no secrets) |

Commit `.env.example` only — never commit `.env`.

### 6.8 Persistence & seeding

- Application uses a **real MongoDB** instance (local or Docker).
- Seed script inserts users and sample tickets/comments for demo.
- Restarting the backend must **not** wipe data (no in-memory store for production path).

---

## 7. Non-functional requirements (Core)

- **NFR-1:** Status transitions enforced server-side in a single state machine module.
- **NFR-2:** Input validation on every write endpoint.
- **NFR-3:** Invalid transitions return 400 with explicit transition error payload.
- **NFR-4:** No secrets in repository.
- **NFR-5:** README documents setup: install, env, seed, run frontend + backend, run tests.

---

## 8. Testing requirements (Core)

| Test | Requirement |
|------|-------------|
| State machine unit/integration | All 5 legal transitions pass; all illegal transitions (including same-state) fail |
| Status API integration | Valid transition persists in DB; invalid transition returns 400 and DB unchanged |
| 404 | Status update on non-existent ticket returns 404 |
| Validation | At least: empty title, invalid priority, unknown user id on create |

Tests run against a test database or isolated MongoDB instance — document approach in `test-strategy.md`.

---

## 9. Definition of done (Core)

- [ ] All items in [acceptance-criteria.md](./acceptance-criteria.md) pass
- [ ] `npm test` (or documented equivalent) passes for backend integration suite
- [ ] App runs locally with MongoDB; seed data loads; board is usable end-to-end
- [ ] `api-contract.md` at repo root documents implemented endpoints
- [ ] No Stretch features partially implemented unless flagged as WIP
