# Tasks — Core Scope (ordered)

> Work top-to-bottom. Stretch tasks are intentionally omitted — add a **Stretch** section later if time allows.  
> Tick items as you complete them. Update [acceptance-criteria.md](./acceptance-criteria.md) in parallel.

---

## 1. Database

- [ ] **1.1** Document MongoDB setup in `database/setup-notes.md` (local install or Docker one-liner).
- [ ] **1.2** Create Mongoose `User` schema: `id` (or `_id` mapped to `id`), `name`, `email`, `role`.
- [ ] **1.3** Create Mongoose `Ticket` schema with all canonical fields from project-context.
- [ ] **1.4** Create Mongoose `Comment` schema with `ticketId` reference to `Ticket`.
- [ ] **1.5** Add indexes: `Ticket.status`, text or regex-friendly index on `title`/`description` for search.
- [ ] **1.6** Write seed script in `database/seed-data/` — users (≥3), tickets across all five statuses, sample comments.
- [ ] **1.7** Add npm script `db:seed` (or documented node command) to load seed data idempotently or with clear reset instructions.
- [ ] **1.8** Verify: run seed, restart MongoDB process (or backend), data still present.

---

## 2. Backend API

- [ ] **2.1** Scaffold Express app in `src/backend/` — `app.js`, `index.js`, MongoDB connection on startup.
- [ ] **2.2** Wire `.env` loading; read `PORT` and `MONGODB_URI` from environment.
- [ ] **2.3** Implement `GET /api/health`.
- [ ] **2.4** Implement `GET /api/users` — return all seeded users ordered by name.
- [ ] **2.5** Implement `GET /api/tickets` — return tickets (search/filter query params stubbed initially, completed in §7).
- [ ] **2.6** Implement `POST /api/tickets` — create with `status: Open`, timestamps, `createdBy`.
- [ ] **2.7** Implement `GET /api/tickets/:id` — single ticket with 404 if missing.
- [ ] **2.8** Implement `PATCH /api/tickets/:id` — update title, description, priority, `assignedTo` only.
- [ ] **2.9** Implement `GET /api/tickets/:id/comments` — oldest first.
- [ ] **2.10** Implement `POST /api/tickets/:id/comments` — create comment, 404 if ticket missing.
- [ ] **2.11** Enable CORS for local Vite dev origin.
- [ ] **2.12** Map Mongoose documents to JSON using canonical field names (`id`, `createdBy`, `assignedTo`).

---

## 3. State machine logic

- [ ] **3.1** Create pure module `src/backend/state-machine/ticketStatus.js` (or `.ts`).
- [ ] **3.2** Implement `isValidTransition(from, to)` with exact five allowed edges from project-context.
- [ ] **3.3** Implement `validNextStates(from)` returning array of legal target statuses.
- [ ] **3.4** Treat `Closed` and `Cancelled` as terminal (`validNextStates` → `[]`).
- [ ] **3.5** Implement `PATCH /api/tickets/:id/status` — body `{ "status": "..." }`.
- [ ] **3.6** Status endpoint loads current status from DB, validates transition, persists on success.
- [ ] **3.7** Ensure `PATCH /api/tickets/:id` **rejects** or strips `status` from body (cannot bypass machine).
- [ ] **3.8** Include `validNextStates` in ticket detail response (or document separate endpoint if used).

---

## 4. Frontend

- [ ] **4.1** Scaffold React + Vite app in `src/frontend/`.
- [ ] **4.2** Configure API base URL (`VITE_API_BASE_URL`) and dev proxy if needed.
- [ ] **4.3** Build `UserPicker` — lists seeded users; stores selection in React context.
- [ ] **4.4** Build kanban `Board` with five `StatusColumn` components.
- [ ] **4.5** Build `TicketCard` — id, title, priority badge, assignee/unassigned indicator.
- [ ] **4.6** Build `TicketDetailPanel` — view/edit fields, status control, comment thread.
- [ ] **4.7** Build `CreateTicketForm` / modal — title, description, priority, optional assignee.
- [ ] **4.8** Wire create, list, detail fetch, field update, status update, comment list/create to API.
- [ ] **4.9** Block create ticket / add comment when no user selected (inline message).
- [ ] **4.10** After mutations, refresh relevant data without full page reload.
- [ ] **4.11** Status dropdown shows only `validNextStates` from API — never all five statuses blindly.

---

## 5. Validation

- [ ] **5.1** Choose validation approach (express-validator, Joi, or Zod) for request bodies.
- [ ] **5.2** `POST /api/tickets`: require non-empty `title`, `description`, `priority`; validate priority enum.
- [ ] **5.3** `POST /api/tickets`: validate `createdBy` references existing user (`INVALID_USER`).
- [ ] **5.4** `POST /api/tickets`: validate `assignedTo` references existing user when provided.
- [ ] **5.5** `PATCH /api/tickets/:id`: reject empty `title`; validate priority enum if present.
- [ ] **5.6** `POST /api/tickets/:id/comments`: require non-empty `message`; validate `createdBy` user exists.
- [ ] **5.7** `PATCH /api/tickets/:id/status`: validate `status` is one of the five known values.
- [ ] **5.8** Return field-level errors in `error.details` for validation failures (400).

---

## 6. Error handling

- [ ] **6.1** Create centralized error middleware — consistent `{ error: { code, message, details? } }` shape.
- [ ] **6.2** Map `INVALID_TRANSITION` to 400 with `currentStatus`, `requestedStatus`, `validNextStates` in `details`.
- [ ] **6.3** Map unknown ticket id to 404 `NOT_FOUND` on GET, PATCH, status PATCH, comments.
- [ ] **6.4** Map validation failures to 400 `VALIDATION_ERROR`.
- [ ] **6.5** Frontend: show server validation messages inline (forms, detail panel).
- [ ] **6.6** Frontend: show distinct UI for transition errors vs generic network failure.
- [ ] **6.7** Log unexpected 500s server-side without leaking stack traces to client in production mode.

---

## 7. Search / filter

- [ ] **7.1** Add `search` query param to `GET /api/tickets` — matches `title` or `description` (case-insensitive).
- [ ] **7.2** Add `status` query param — support one or multiple statuses.
- [ ] **7.3** Combine search + status with AND logic when both present.
- [ ] **7.4** Build `SearchBar` component — debounced input triggers list refetch.
- [ ] **7.5** Build `StatusFilter` chips — multi-select toggles status query param(s).
- [ ] **7.6** Clearing all status filters shows all statuses (subject to active search).
- [ ] **7.7** Board re-renders columns with only matching tickets after search/filter changes.

---

## 8. Testing

- [ ] **8.1** Configure Jest + Supertest in `tests/` (or `src/backend` co-located `__tests__`).
- [ ] **8.2** State machine tests: assert all 5 legal transitions return true.
- [ ] **8.3** State machine tests: assert illegal transitions (including same-state) return false.
- [ ] **8.4** Integration: seed ticket in `Open`, `PATCH` status to `In Progress` → 200 and DB updated.
- [ ] **8.5** Integration: ticket in `In Progress`, `PATCH` status to `Closed` → 400, DB unchanged.
- [ ] **8.6** Integration: status `PATCH` on non-existent id → 404.
- [ ] **8.7** Integration: create ticket validation — empty title, bad priority, unknown user → 400.
- [ ] **8.8** Document test DB strategy (separate database name or drop between runs) in `test-strategy.md`.
- [ ] **8.9** Record results in `test-results.md` after first green run.

---

## 9. Docs

- [ ] **9.1** Write root `README.md` — prerequisites, install, env setup, seed, run dev servers, run tests.
- [ ] **9.2** Ensure `.env.example` lists all required variables (no secrets).
- [ ] **9.3** Write `api-contract.md` — every implemented endpoint with request/response/error examples.
- [ ] **9.4** Write `data-model.md` — Mongoose schemas aligned with project-context fields.
- [ ] **9.5** Document state machine and dedicated status endpoint in README (legal transitions table).
- [ ] **9.6** Copy or sync finalized acceptance checklist to root `acceptance-criteria.md` if required by submission.
