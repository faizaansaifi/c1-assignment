# Test Strategy

Testing plan for the Support Ticket Management System (Core scope). Authoritative behavior: [api-contract.md](api-contract.md), [acceptance-criteria.md](acceptance-criteria.md), [design-notes.md](design-notes.md).

**Stack:** Jest + Supertest  
**Location:** `tests/` at repo root  
**Run command (target):** `npm test` from repo root (after Jest is configured)

---

## Test Scope

### What we are proving

Core is a small internal ticket board. The highest-risk behavior is the **ticket status state machine** — a bad transition corrupts workflow data and undermines trust in the board. Validation and error envelopes are the second priority: writes must fail predictably with the right HTTP status and JSON shape.

### Mandatory tier (must pass for Core to be "done")

**Backend integration tests** that exercise the real Express app against a real MongoDB test database and prove:

1. **Every legal status transition succeeds** — `PATCH /api/tickets/:id/status` returns **200**, persists the new status, and returns updated ticket JSON.
2. **Every invalid transition is rejected with the correct status code** — **400** `INVALID_TRANSITION` with `error.details` containing `currentStatus`, `requestedStatus`, and `validNextStates`; the database status is unchanged.
3. **Status updates on missing tickets return 404** — `NOT_FOUND`, not 400 or 500.

Unit tests of the pure state machine module support this tier but do **not** replace it. Integration tests are the proof that routing, validation, controllers, Mongoose, and the domain module work together.

### Secondary tier (strongly recommended, same sprint)

- Integration tests for **write validation** (create ticket, update fields, add comment) — 400 responses with expected `code` and field `details`.
- Integration tests for **404 paths** on ticket-scoped routes (`GET`, `PATCH`, `POST /comments`) with non-existent and malformed ids.
- **Unit tests** for `backend/src/domain/ticketStateMachine.js` — fast, exhaustive transition matrix without I/O.

### Optional tier (time permitting)

- Focused **component tests** for error-mapping utilities and one or two critical UI guards.
- Manual smoke checks documented in README (board load, create, transition, comment).

### Out of scope for Core

See [Tests Not Covered](#tests-not-covered-and-why) — full browser E2E, load/performance testing, and broad frontend component coverage are deliberately deferred.

### Test database

Integration tests use a **dedicated MongoDB database**, not the dev seed database.

| Variable | Purpose |
|----------|---------|
| `MONGODB_URI` | Connection string; tests should use a separate DB name (e.g. `support_tickets_test`) |
| `NODE_ENV=test` | Optional signal for test-only config |

**Setup per run:**

1. Connect to test DB.
2. Drop or clear collections (`users`, `tickets`, `comments`) in `beforeAll` / `beforeEach`.
3. Insert minimal fixtures (at least one user; tickets created per test or in shared setup).
4. Disconnect in `afterAll`.

Tests must not require manually wiping production seed data. Document the test DB name in README.

### Fixtures

Keep fixtures minimal:

- **Users:** 1–2 seeded users with known ObjectIds (created in test setup, not dependent on `db:seed`).
- **Tickets:** created via `POST /api/tickets` or direct Mongoose insert with explicit `status` when testing transitions from a specific state.
- **Assertions:** after mutating calls, re-read the ticket from MongoDB (not only the HTTP response) to verify persistence.

---

## Unit Tests

Pure logic with no HTTP and no database. Fast; run on every `npm test` invocation.

### `backend/src/domain/ticketStateMachine.js`

Import `canTransition`, `getValidNextStatuses`, `STATUSES`, `TRANSITIONS` directly.

| Area | Cases |
|------|--------|
| **Legal transitions (5 edges)** | `Open`→`In Progress`, `Open`→`Cancelled`, `In Progress`→`Resolved`, `In Progress`→`Cancelled`, `Resolved`→`Closed` — `canTransition` returns `true`; `getValidNextStatuses(from)` includes target |
| **Same-status** | For each of the five statuses, `canTransition(S, S)` returns `false` |
| **Terminal states** | From `Closed` and `Cancelled`, `canTransition` is `false` for every target; `getValidNextStatuses` returns `[]` |
| **Skipped states** | Examples: `Open`→`Resolved`, `Open`→`Closed`, `In Progress`→`Open`, `In Progress`→`Closed`, `Resolved`→`Open`, `Resolved`→`In Progress`, `Resolved`→`Cancelled` — all `false` |
| **Unknown status** | `canTransition('Unknown', 'Open')` and `getValidNextStatuses('Unknown')` return `false` / `[]` |
| **`getValidNextStatuses` shape** | Returns a new array (not the frozen internal reference); exact contents per source status match `TRANSITIONS` |

**File:** `tests/unit/ticketStateMachine.test.js`

### Frontend utilities (optional unit tests)

Low cost, high value for regression on the validation pass:

| Module | Cases |
|--------|--------|
| `src/frontend/src/utils/mapFieldErrors.js` | Array messages, string messages, empty/undefined `details` |
| `src/frontend/src/utils/applyApiFormErrors.js` | `VALIDATION_ERROR` field mapping; `INVALID_USER` → `createdBy` / `assignedTo`; network/500 → banner only |
| `src/frontend/src/utils/unwrapApi.js` | Missing `ticket` / `comment` throws `ApiError` with `INVALID_RESPONSE` |

**Files:** `tests/unit/frontend/mapFieldErrors.test.js`, etc. (or colocated `*.test.js` under frontend if Vitest is added later — Jest at repo root is the default for this project).

---

## Component Tests

Not part of the mandatory tier. Core UI is thin wrappers around API data; manual verification plus integration tests on the API provide most confidence within a one-week scope.

If time allows, prefer **utility and guard tests** over rendering the full board:

| Component / area | Worth testing? | Rationale |
|------------------|----------------|-----------|
| `mapFieldErrors` / `parseApiFormErrors` | Yes (unit) | Pure functions; cheap |
| `CreateTicketModal` submit guard | Maybe | Assert submit blocked when `selectedUserId` is empty |
| `TicketDetailPage` | No (Core) | Heavy mocking of fetch + router; better covered by API integration + manual smoke |
| Kanban / `BoardPage` | No (Core) | Layout and grouping are straightforward; E2E would be the real proof |

**Tooling if pursued:** React Testing Library + Vitest in `src/frontend/`, or Jest with `jsdom` at repo root. Not required for Core sign-off.

---

## API / Integration Tests

**Mandatory.** Use Supertest against `backend/src/app.js` (export the Express app without calling `listen()`). MongoDB must be running locally or in CI.

### State machine — legal transitions (required)

For each row: seed or create a ticket in `fromStatus`, `PATCH /api/tickets/:id/status` with `{ "status": "toStatus" }`, assert **200**, response body `ticket.status === toStatus`, and a direct DB read confirms persistence.

| # | From | To |
|---|------|-----|
| 1 | `Open` | `In Progress` |
| 2 | `Open` | `Cancelled` |
| 3 | `In Progress` | `Resolved` |
| 4 | `In Progress` | `Cancelled` |
| 5 | `Resolved` | `Closed` |

Also assert response includes sensible `validNextStates` for the new status (e.g. after moving to `In Progress`, next states are `Resolved` and `Cancelled`).

**File:** `tests/integration/ticketStatus.transitions.test.js`

### State machine — invalid transitions (required)

For each case: assert **400**, `error.code === 'INVALID_TRANSITION'`, `error.details` has `currentStatus`, `requestedStatus`, `validNextStates`, and DB status unchanged.

**Categories to cover:**

| Category | Examples | Expected `validNextStates` in details |
|----------|----------|--------------------------------------|
| Same-status | `Open`→`Open`, `Closed`→`Closed` | Per current status |
| Skip / backward | `Open`→`Closed`, `Open`→`Resolved`, `In Progress`→`Open`, `Resolved`→`In Progress` | Per current status |
| Terminal | `Closed`→`Open`, `Cancelled`→`In Progress` | `[]` |
| Wrong terminal path | `Resolved`→`Cancelled` | `['Closed']` |

Include at least one case per non-terminal source status plus both terminal sources. A parameterized table (loop over `[from, to, shouldFail]`) keeps the matrix maintainable.

### State machine — not found (required)

| Request | Id | Expected |
|---------|-----|----------|
| `PATCH /api/tickets/:id/status` | Valid ObjectId, no document | **404** `NOT_FOUND` |
| `PATCH /api/tickets/:id/status` | Malformed id (not 24-char hex) | **404** `NOT_FOUND` |

### Validation — create ticket (recommended)

`POST /api/tickets` with a valid `createdBy` fixture user:

| Case | Expected |
|------|----------|
| Missing `title` | **400** `VALIDATION_ERROR`, `details.title` |
| Whitespace-only `title` | **400** (trimmed empty) |
| Missing `description` | **400** `VALIDATION_ERROR` |
| Invalid `priority` | **400** `VALIDATION_ERROR` |
| Non-existent `createdBy` | **400** `INVALID_USER` |
| Non-existent `assignedTo` | **400** `INVALID_USER` |
| Body includes `status: "Closed"` | **400** (forbidden) or created as `Open` — match implemented behavior and lock it in |

**File:** `tests/integration/tickets.create.test.js`

### Validation — update ticket (recommended)

| Case | Expected |
|------|----------|
| `PATCH` with empty body | **400** `VALIDATION_ERROR` (`_form` or equivalent) |
| `PATCH` with `status` in body | **400** `VALIDATION_ERROR` on `status`; status unchanged in DB |
| `PATCH` with non-existent `assignedTo` | **400** `INVALID_USER` |

**File:** `tests/integration/tickets.update.test.js`

### Validation — comments (recommended)

| Case | Expected |
|------|----------|
| Empty `message` | **400** `VALIDATION_ERROR` |
| Whitespace-only `message` | **400** |
| Non-existent `createdBy` | **400** `INVALID_USER` |
| Valid comment on existing ticket | **201**, comment persisted |
| Comment on non-existent ticket id | **404** `NOT_FOUND` |
| Comment on malformed ticket id | **404** `NOT_FOUND` |

**File:** `tests/integration/comments.test.js`

### Read endpoints (smoke)

| Case | Expected |
|------|----------|
| `GET /api/users` | **200**, `users` array |
| `GET /api/tickets/:id` missing / malformed id | **404** |
| `GET /api/tickets` with invalid `status` query | **400** |

**File:** `tests/integration/tickets.read.test.js`

### Error envelope

Any non-2xx test should assert:

```json
{
  "error": {
    "code": "STRING",
    "message": "string"
  }
}
```

and `details` when the contract promises it (`VALIDATION_ERROR`, `INVALID_TRANSITION`, `INVALID_USER`).

---

## Edge Case Tests

Cases beyond the happy path. Group with integration tests unless noted.

### State machine edge cases

| Case | Expected |
|------|----------|
| `PATCH .../status` with unknown status string (e.g. `"Done"`) | **400** `VALIDATION_ERROR` before transition logic |
| `PATCH .../status` with missing `status` field | **400** `VALIDATION_ERROR` |
| `PATCH .../status` with extra fields in body | **400** (strict schema) or ignored — assert implemented behavior |
| Two rapid legal transitions in sequence | Second succeeds from updated state (e.g. `Open`→`In Progress`→`Resolved`) |
| Invalid transition after valid one | DB remains at last legal status |

### Id and routing edge cases

| Case | Expected |
|------|----------|
| Malformed `:id` on `GET`, `PATCH`, `POST /comments` | **404** `NOT_FOUND` (via `requireTicketId`) |
| Valid id format but deleted ticket | **404** |

### Referential integrity

| Case | Expected |
|------|----------|
| Assign ticket to non-existent user | **400** `INVALID_USER`, `details.assignedTo` |
| Create ticket with valid assignee, then verify `assignedToUser` on `GET` | Populated on detail response |

### Search / filter (light integration)

| Case | Expected |
|------|----------|
| `GET /api/tickets?q=keyword` | Only tickets matching title or description |
| `GET /api/tickets?status=Open&status=In Progress` | Filter intersection |
| `q` empty or whitespace | Ignored; all tickets (subject to status filter) |

Lower priority than state machine; add if time remains after mandatory tests are green.

### Frontend edge cases (manual or optional)

| Case | How verified |
|------|----------------|
| API unreachable on board load | Manual — `ErrorBanner` with retry |
| `NOT_FOUND` while detail drawer open | Manual — drawer closes, board refetches |
| No user selected — create / comment | Manual or component test — submit blocked |

---

## Tests Not Covered (and why)

Honest scope boundaries for a **one-week Core** delivery. Omissions are deliberate, not oversights.

| Area | Not covered | Why it's reasonable for Core |
|------|-------------|------------------------------|
| **Full frontend E2E** (Playwright / Cypress) | Browser flows across board, drawer, modal, and real network | High setup and flake cost; API integration tests prove business rules; manual smoke covers UI wiring. E2E is the right next step for a hardening sprint, not week-one Core. |
| **Load / performance testing** | Concurrent transitions, large ticket lists, search at scale | Internal tool with seeded data; no SLA. Indexes are documented; profiling is premature. |
| **Broad component test suite** | Every form field, kanban column, filter chip | Thin presentation layer; RTL tests duplicate API contract tests without catching state-machine bugs. Utilities + manual QA are enough. |
| **Visual / accessibility regression** | Screenshot diffing, axe audits | Out of assessment scope; no a11y requirement in Core brief. |
| **Security testing** | Auth bypass, injection fuzzing, rate limiting | No auth in Core; Zod + Mongoose provide baseline input handling; no public multi-tenant exposure assumed. |
| **Cross-browser matrix** | Safari, Firefox, mobile | Dev-targeted Chrome/Edge is sufficient for internal demo. |
| **CI pipeline** | GitHub Actions running MongoDB service | Local `npm test` + documented setup meets AC; CI is stretch. |
| **Contract / OpenAPI fuzzing** | Schemathesis, Dredd | Hand-written Supertest cases match `api-contract.md` directly. |
| **Disaster recovery** | MongoDB failover, backup restore | Local dev MongoDB only. |
| **Stretch features** | Audit log, notifications, attachments | Explicitly out of Core scope — no tests planned. |

### What we rely on instead

1. **Mandatory backend integration tests** — state machine correctness and persistence (the assessment's explicit bar).
2. **Unit tests on the pure state machine** — exhaustive matrix without DB churn.
3. **Targeted validation integration tests** — 400/404 shapes that the UI depends on.
4. **Manual smoke checklist** — README steps: seed, open board, create ticket, legal transition, illegal transition shows inline error, add comment.
5. **Documentation** — `api-contract.md`, `acceptance-criteria.md`, and `test-results.md` after a recorded test run.

### Success criteria

Core testing is complete when:

- [ ] `npm test` exits 0 with MongoDB available
- [ ] All five legal transitions pass integration tests
- [ ] Illegal transitions (including same-state and terminal-state) return **400** `INVALID_TRANSITION` with correct `details` and unchanged DB
- [ ] Status update on missing ticket returns **404**
- [ ] Results recorded in `test-results.md` with date, command, and pass count
