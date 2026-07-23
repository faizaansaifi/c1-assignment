# Pull Request — Support Ticket Management System (Core)

## Summary

Delivers the **Core** scope of the internal Support Ticket Management System: a full-stack kanban app where seeded users create tickets, search/filter the board, edit ticket fields, add comments, and move tickets through a **backend-enforced** five-state lifecycle. Status transition rules live in a single pure module; the API is authoritative and the React UI reads `validNextStates` from responses.

MongoDB persistence with init/seed scripts, Zod validation on all writes, consistent JSON error envelopes, 36 passing integration tests, and full setup/documentation for a clean clone.

---

## Features Implemented

### Users
- Four seeded users (Agent, Lead, Admin roles) via `npm run db:seed`
- `GET /api/users` for picker and assignee dropdowns
- Header **User picker** — selected user is `createdBy` on create ticket and add comment
- Client-side guard when no user is selected (create/comment blocked with message)
- No user CRUD UI or API

### Tickets — board & list
- Kanban board with five columns: `Open`, `In Progress`, `Resolved`, `Closed`, `Cancelled`
- `GET /api/tickets` with optional `q` (title/description search) and multi-value `status` filter (AND logic)
- Debounced search (~300ms); empty-state when filters match nothing
- Ticket cards show short id, title, priority badge, assignee initials

### Tickets — create & detail
- **Create ticket** modal: title, description, priority, optional assignee; server sets `status` to `Open`
- **Detail drawer**: view/edit title, description, priority, assignee; save without changing status
- Status changes only via **“Move to”** dropdown populated from `validNextStates` (not all five statuses)
- Inline errors for validation, invalid transitions, and network failures

### Comments
- Comments on ticket detail, oldest first, with author name and timestamp
- `POST /api/tickets/:id/comments` with `message` and `createdBy`
- Allowed on tickets in any status including `Closed` and `Cancelled`

### State machine (signature requirement)
- Legal transitions only: `Open`→`In Progress`/`Cancelled`, `In Progress`→`Resolved`/`Cancelled`, `Resolved`→`Closed`
- `PATCH /api/tickets/:id/status` — illegal transitions return **400** `INVALID_TRANSITION` with `currentStatus`, `requestedStatus`, `validNextStates`
- `status` forbidden on create and on field-update `PATCH`

### Operations & docs
- Root `README.md` with verified setup path (`postinstall`, env, Docker MongoDB, init, seed, run, test)
- `api-contract.md`, `data-model.md`, `ui-flow.md`, `test-strategy.md`, `test-results.md`
- Assessment artifacts: `candidate-info.md`, `tool-workflow.md`, `debugging-notes.md`, `code-review-notes.md`, `review-fixes.md`

---

## Technical Changes

### Backend (`backend/src/`)

| Area | Implementation |
|------|----------------|
| Entry | `server.js` — loads root `.env`, connects MongoDB, listens on `PORT` (default 3001) |
| App | `app.js` — CORS for Vite, JSON body, `/api/users`, `/api/tickets`, `/api/health`, error handler |
| Domain | `domain/ticketStateMachine.js` — `canTransition`, `getValidNextStatuses` (no Express/Mongoose) |
| Models | `User`, `Ticket`, `Comment` — Mongoose schemas, indexes, `id` JSON transform |
| Controllers | `ticketController.js`, `userController.js` — business logic, referential checks |
| Validation | `validation/schemas.js` (Zod) + `middleware/validate.js` |
| Middleware | `requireTicketId` (malformed id → 404), `errorHandler` (`AppError` envelope) |
| Errors | `errors/AppError.js` — `VALIDATION_ERROR`, `INVALID_USER`, `INVALID_TRANSITION`, `NOT_FOUND`, `INTERNAL_ERROR` |

**API surface:**

- `GET /api/health`
- `GET /api/users`
- `GET /api/tickets` · `POST /api/tickets`
- `GET /api/tickets/:id` · `PATCH /api/tickets/:id` · `PATCH /api/tickets/:id/status`
- `POST /api/tickets/:id/comments`

### Frontend (`src/frontend/src/`)

| Area | Implementation |
|------|----------------|
| Pages | `BoardPage` (kanban, search, filter), `TicketDetailPage` (drawer) |
| Components | `TicketCard`, `CreateTicketModal`, `UserPicker`, `StatusFilter`, `ErrorBanner`, `PriorityBadge` |
| API | `api/client.js` — fetch wrapper, `ApiError`, endpoint helpers |
| Context | `UserContext` — selected acting user |
| Utils | `mapFieldErrors`, `applyApiFormErrors`, `unwrapTicket` / `unwrapComment` |
| Dev | Vite proxy `/api` → `3001`; `envDir` points to repo root for `.env` |

### Tooling & repo

- Root `package.json` scripts: `db:init`, `db:seed`, `backend:start`, `frontend:dev`, `frontend:build`, `test`
- `postinstall` installs `backend/` and `src/frontend/` dependencies
- Jest config + `tests/` integration suite with `mongodb-memory-server`

---

## Database Changes

### Collections

| Collection | Purpose |
|------------|---------|
| `users` | Seeded staff (4 users) |
| `tickets` | Support issues with status lifecycle |
| `comments` | Thread per ticket |

### Indexes (via `npm run db:init`)

- **users:** unique `email`, `name`
- **tickets:** `status`, text(`title`, `description`), `createdBy`, sparse `assignedTo`, `createdAt` desc
- **comments:** compound `{ ticketId, createdAt }`, `createdBy`

### Scripts

| Command | Behavior |
|---------|----------|
| `npm run db:init` | Create collections if missing; `syncIndexes()` on all models |
| `npm run db:seed` | **Wipes** users/tickets/comments; inserts 4 users, 10 tickets (all 5 statuses), 10 comments |

Connection: `MONGODB_URI` in root `.env` (default `mongodb://localhost:27017/support-tickets`).

**Note:** List search uses case-insensitive regex on title/description, not MongoDB `$text` — text index exists but is unused at current scale (see Known Limitations).

---

## Testing Done

| Suite | Tests | What it proves |
|-------|------:|----------------|
| `tests/tickets.stateMachine.test.js` | 33 | All 5 legal transitions persist; full invalid matrix returns 400 `INVALID_TRANSITION` with contract `details`; create defaults to `Open` |
| `tests/tickets.validation.test.js` | 3 | Missing title, invalid priority, non-existent `createdBy` → 400 with expected codes |

**Last run:** 36/36 passed (`npm test`, ~9s). Uses in-memory MongoDB — no local instance required.

**Not automated:** Frontend E2E, browser matrix, load tests, full validation matrix for every write endpoint (see `test-strategy.md` for scope).

**Manual smoke (recommended):** Select user → create ticket → legal transition → attempt illegal transition → search/filter → add comment → restart MongoDB and confirm seed data persists.

---

## AI Usage Summary

Built with **Cursor Agent** (Claude). Workflow documented in `tool-workflow.md` and `tool-specific/other-tool-workflow/tool-usage-notes.md`.

| Phase | How AI was used |
|-------|-----------------|
| Planning | `project-context.md`, `spec.md`, `api-contract.md`, `data-model.md` before code |
| Implementation | Incremental prompts per layer (DB → state machine → API → frontend) |
| Hardening | Dedicated validation/error-handling audit; code review with **rejected** suggestions logged |
| Testing | Jest + Supertest suite; raw test output captured in `test-results.md` |
| Debugging | `debugging-notes.md` — dual Mongoose instance, 404 vs 400 id handling, etc. |

AI generated scaffolding and boilerplate; **spec and contracts were enforced** — state machine rules were not delegated to the frontend, and several review suggestions ($text search, optimistic locking, shared constants package) were explicitly declined.

---

## Screenshots / Demo Notes

_No screenshots committed in this PR._

**Demo script (local):**

1. `npm install` → `cp .env.example .env` → start MongoDB (Docker `mongo:7` on 27017)
2. `npm run db:init` && `npm run db:seed`
3. Terminal A: `npm run backend:start` → http://localhost:3001/api/health
4. Terminal B: `npm run frontend:dev` → http://localhost:5173
5. Pick **Priya Sharma** (or any user) in header
6. Create a ticket — appears in **Open**
7. Open card → **Move to** → `In Progress` → try illegal jump (e.g. refresh and confirm dropdown only shows legal next states)
8. Search `VPN` or filter **In Progress** — board updates
9. Post a comment in detail drawer

Seed includes a **Cancelled** VPN ticket and multi-comment thread for search/UI demos.

---

## Known Limitations

### Stretch scope — not implemented

Per `spec.md` §3, the following were **out of scope** for this PR:

- Authentication / login / sessions
- User create, edit, or delete
- Drag-and-drop between kanban columns
- Ticket delete; comment edit or delete
- Pagination, sort UI, audit/history trail
- Email notifications, file attachments
- Role-based permissions (role is display-only on seeded users)
- Frontend unit or E2E test suites

### Core gaps and accepted trade-offs

| Limitation | Detail |
|------------|--------|
| **No auth** | Anyone with API access can act as any seeded user via `createdBy` in the request body |
| **Last-write-wins** | Concurrent status PATCHes on the same ticket — no optimistic locking |
| **Regex search** | `GET /api/tickets?q=` uses regex, not `$text`; text index is defined but unused |
| **Status label duplication** | Status strings defined separately in model, Zod, state machine, and frontend constants (no shared package) |
| **List response shape** | `validNextStates` included on list items though `api-contract.md` list example omits it |
| **Partial validation test coverage** | Integration tests cover state machine + 3 create cases; not every AC-V* endpoint |
| **UserPicker loading UX** | No loading indicator while users fetch; empty dropdown until loaded |
| **`PATCH` error ordering** | Bad `assignedTo` on non-existent ticket id may return 400 before 404 |
| **No CI pipeline** | Tests run locally; no GitHub Actions workflow in repo |
| **MongoDB required for dev** | App and seed scripts need a running MongoDB; tests do not |

---

## Future Improvements

1. **Stretch features** — Auth, drag-and-drop, delete flows, pagination (if product scope expands)
2. **`$text` search** — Wire list query to text index when ticket volume grows
3. **Broader integration tests** — Comment validation, update-ticket 404 paths, list query validation
4. **Frontend tests** — RTL/Vitest for error-mapping utilities and critical guards
5. **CI** — GitHub Actions with MongoDB service container + `npm test` on PR
6. **Optimistic locking** — Version field on tickets for concurrent status updates
7. **Shared status constants** — Build-step or generated types to prevent enum drift
8. **Production frontend** — Serve `frontend:build` output; document `VITE_API_BASE_URL` for non-proxy deploys
9. **UserPicker polish** — Loading state; retry on `GET /api/users` failure
