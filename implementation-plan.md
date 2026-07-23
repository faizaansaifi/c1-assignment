# Implementation Plan

## Overview

Build the **Core** scope of the Support Ticket Management System in layers: persistence first, then API + state machine, then frontend, then search/filter, then tests and docs. The goal is a working kanban board backed by real MongoDB data, with status transitions enforced on the server — not a polished product, but a correct one.

**Stack:** React + Vite · Node.js + Express · MongoDB + Mongoose · Jest + Supertest

**Build order (high level):**

1. MongoDB + Mongoose schemas + seed data  
2. Express API skeleton + error envelope  
3. **State machine module** + dedicated status endpoint (before general frontend work)  
4. Remaining CRUD endpoints + validation  
5. React board UI wired to API  
6. Search / filter  
7. Integration tests + documentation  

**Definition of done:** All Core items in `acceptance-criteria.md` ticked; `npm test` green; README verified from a clean clone.

Detailed step-by-step tasks live in `tool-specific/other-tool-workflow/tasks.md`.

---

## Task Breakdown

Work proceeds in dependency order. Each phase should be demonstrable before moving on.

### Phase 1 — Database & project scaffold

| # | Task | Output |
|---|------|--------|
| 1.1 | Document MongoDB setup | `database/setup-notes.md` |
| 1.2 | Mongoose schemas: User, Ticket, Comment | `src/backend/models/` |
| 1.3 | Indexes on `status`, search-friendly fields | Schema definitions |
| 1.4 | Seed script (≥3 users, tickets in all 5 statuses, sample comments) | `database/seed-data/` + `db:seed` script |
| 1.5 | Verify persistence after restart | Manual check |

### Phase 2 — Backend foundation

| # | Task | Output |
|---|------|--------|
| 2.1 | Express app, MongoDB connect, `.env` loading | `src/backend/app.js`, `index.js` |
| 2.2 | Centralized error middleware | Consistent `{ error: { code, message, details? } }` |
| 2.3 | `GET /api/health`, `GET /api/users` | Health + user picker data |
| 2.4 | CORS for Vite dev | Middleware config |

### Phase 3 — State machine (priority — do not rush or delegate blindly)

| # | Task | Output |
|---|------|--------|
| 3.1 | Pure `ticketStatus` module: `isValidTransition`, `validNextStates` | `src/backend/state-machine/` |
| 3.2 | `PATCH /api/tickets/:id/status` endpoint | Route + service |
| 3.3 | Block `status` on `POST` create (force `Open`) and `PATCH` field update | Validation / schema strip |
| 3.4 | Return `validNextStates` on ticket detail (or status error payload) | API response shape |
| 3.5 | State machine unit tests (5 legal + illegal matrix) | `tests/` |

### Phase 4 — Ticket & comment API

| # | Task | Output |
|---|------|--------|
| 4.1 | `GET /api/tickets` (list; search/filter params added in Phase 6) | Route |
| 4.2 | `POST /api/tickets`, `GET /api/tickets/:id`, `PATCH /api/tickets/:id` | CRUD |
| 4.3 | `GET/POST /api/tickets/:id/comments` | Comment routes |
| 4.4 | Request validation on all write endpoints | Middleware / schemas |
| 4.5 | Integration tests: create validation, status persistence, 404s | `tests/` |

### Phase 5 — Frontend

| # | Task | Output |
|---|------|--------|
| 5.1 | Vite + React scaffold, API client, env config | `src/frontend/` |
| 5.2 | `UserPicker` + context | Acting user for create/comment |
| 5.3 | Kanban board: 5 columns, `TicketCard` | `Board`, `StatusColumn`, `TicketCard` |
| 5.4 | `TicketDetailPanel`: fields, status control, comments | Detail drawer/panel |
| 5.5 | `CreateTicketForm` / modal | Create flow |
| 5.6 | Wire all API calls; refresh on mutation | No full page reload |
| 5.7 | Status UI driven by `validNextStates` from API only | No hardcoded transition table in frontend |

### Phase 6 — Search & filter

| # | Task | Output |
|---|------|--------|
| 6.1 | Server-side `search` + `status` query params on list endpoint | `GET /api/tickets` |
| 6.2 | `SearchBar` (debounced) + `StatusFilter` chips | Frontend components |
| 6.3 | AND logic; empty search/filter edge cases | Empty state UI |

### Phase 7 — Docs & final verification

| # | Task | Output |
|---|------|--------|
| 7.1 | `README.md`, `api-contract.md`, `data-model.md` | Root docs |
| 7.2 | Run full acceptance checklist | `acceptance-criteria.md` ticked |
| 7.3 | Record test run | `test-results.md` |
| 7.4 | Clean-clone README verification | AC-D1, AC-D8 |

---

## Milestones

| Milestone | Done when | Target checkpoint |
|-----------|-----------|-------------------|
| **M1 — Data layer** | Seed runs; tickets/users/comments in MongoDB; survives backend restart | End of Phase 1 |
| **M2 — API skeleton** | Health + users + error envelope working | End of Phase 2 |
| **M3 — State machine proven** | All 5 legal transitions pass tests; illegal transitions return 400 with `validNextStates`; field PATCH cannot change status | End of Phase 3 |
| **M4 — API complete** | Full ticket/comment CRUD + validation; integration tests green for Core API paths | End of Phase 4 |
| **M5 — Board usable** | Create ticket, view board, open detail, transition status, add comment — all via UI | End of Phase 5 |
| **M6 — Search & filter** | Keyword + status filter with AND logic; empty states handled | End of Phase 6 |
| **M7 — Submission-ready** | All Core acceptance criteria met; README works from clean clone; `npm test` passes | End of Phase 7 |

**Critical path:** M1 → M3 → M5. If time runs short, protect M3 (state machine + tests) before UI polish or Stretch features.

---

## AI Usage Plan

I will use Cursor (and this chat) as a **pair programmer**, not an autopilot. The assessment is graded on judgment — especially the state machine — so I need to own the decisions and understand every line that ships.

### Where I will use AI

| Activity | How | Review bar |
|----------|-----|------------|
| **Architecture sanity-checks** | Paste `project-context.md` + a proposed folder layout or API shape; ask "does this violate the spec?" before coding | Accept only if aligned with project-context; reject suggestions that add Stretch scope |
| **Boilerplate generation** | Scaffold Express app structure, Mongoose schema stubs, Vite config, Jest/Supertest setup | Read **line by line** before keeping; strip unused deps and magic defaults |
| **Validation & error envelope** | Generate Zod/Joi schemas and error middleware from `api-contract.md` draft | Verify every field name matches `createdBy` / `assignedTo`; test with curl before trusting |
| **Frontend component stubs** | Board layout, card markup, form wiring patterns | I own component structure and state flow; AI output is a starting point |
| **Test-case brainstorming** | "What illegal transitions am I missing?" / "Edge cases for concurrent status PATCH" | I write the final test table; AI suggestions are a checklist to accept or reject |
| **Debugging** | Paste stack traces, failing Supertest output, or Mongoose errors | Use AI to narrow hypotheses; I confirm the fix against the state machine rules |
| **Documentation drafts** | README sections, `api-contract.md` skeleton from implemented routes | Verify against actual code and clean-clone run before committing |

### Where I will NOT lean on AI

| Activity | Why | My approach |
|----------|-----|-------------|
| **State machine transition table** | This is the piece the assessment is watching most closely | I write `isValidTransition` / `validNextStates` myself from `project-context.md`, then ask AI to **review** for missing cases — not to generate the table |
| **Status endpoint behavior** | Easy to get subtly wrong (same-state, terminal states, bypass via PATCH) | I implement the status route and rejection payloads first; AI can review, not author |
| **Acceptance criteria sign-off** | I need to have actually run each check | Manual verification; AI does not tick boxes for me |
| **Committing without reading** | Boilerplate often drifts field names (`createdById` vs `createdBy`) or status strings (`InProgress` vs `In Progress`) | Every AI-generated file gets a full read before save |
| **Stretch features** | Scope creep | Defer unless Core checklist is green |

### Session workflow

1. Paste `tool-specific/other-tool-workflow/project-context.md` at the start of each session.  
2. State the current milestone and specific task (e.g. "Phase 3.2 — status endpoint only").  
3. Generate or edit in small chunks; run tests after each chunk.  
4. Log notable prompts and decisions in `ai-prompts/` and `final-ai-usage-summary.md` at the end.

---

## Risks

| # | Risk | Likelihood | Impact |
|---|------|------------|--------|
| R1 | **State machine implemented loosely in both frontend and backend, drifting out of sync** — e.g. frontend hardcodes allowed transitions while backend has a different table; or frontend shows all five statuses in a dropdown | High | **Critical** — fails AC-5/AC-6 and undermines the core judgment being assessed |
| R2 | **Status bypass** — `status` changeable via `PATCH /api/tickets/:id` or `POST` create | Medium | **Critical** — invalidates the state machine design |
| R3 | **Status string mismatch** — `In Progress` vs `InProgress` stored or compared inconsistently | Medium | High — transitions silently fail or wrong column |
| R4 | **Validation only on frontend** — empty titles or invalid users slip through | Medium | High — fails AC-10 / Validation section |
| R5 | **In-memory or mock DB during dev** — data lost on restart; false sense of "done" | Low | High — fails non-negotiable persistence requirement |
| R6 | **Time spent on UI polish before state machine tests pass** | Medium | Medium — board looks done but Core logic is untested |
| R7 | **Test DB vs dev DB collision** — integration tests wipe or pollute seed data | Medium | Medium — flaky tests, confusing local state |
| R8 | **Scope creep into Stretch** — auth, drag-and-drop, delete | Medium | Medium — Core checklist incomplete at submission |
| R9 | **README drift** — setup steps don't work from clean clone | Medium | Medium — fails AC-D1 / AC-D8 |
| R10 | **Concurrent status updates** — stale UI after race; user thinks transition failed or succeeded incorrectly | Low | Low–Medium — acceptable for assessment if API is correct; UI should refresh on error |

---

## Mitigation

| Risk | Mitigation |
|------|------------|
| **R1 — Frontend/backend state machine drift** | **Backend is the single source of truth.** One pure module (`state-machine/ticketStatus.js`) owns the transition table. Frontend **never** hardcodes allowed edges — it only renders options from `validNextStates` returned by the API (ticket detail or error `details`). If the API says `[]`, the status control is disabled. Re-test after any backend change. |
| **R2 — Status bypass** | Dedicated `PATCH /api/tickets/:id/status` only; field-update schema explicitly rejects or strips `status`; create always sets `Open` server-side. Integration test: PATCH field with `status` in body → unchanged. |
| **R3 — Status string mismatch** | Define status enum constants in one backend module; use exact strings from project-context (`In Progress` with space); seed data and tests use the same constants; grep for `InProgress` before submit. |
| **R4 — Frontend-only validation** | Implement server validation first; treat frontend guards as UX only. Cover writes with Supertest negative cases before wiring UI. |
| **R5 — No real persistence** | MongoDB required from day one; M1 includes restart verification; no `Map()` or array store for tickets in production path. |
| **R6 — UI before logic** | Milestone order enforces M3 before M5; do not style the board until state machine tests are green. |
| **R7 — Test DB collision** | Use separate `MONGODB_URI` for tests (e.g. `support-tickets-test`); document in `test-strategy.md`; drop/clean in `beforeEach` or `beforeAll`. |
| **R8 — Scope creep** | `tasks.md` has no Stretch section; defer new features unless Core checklist is complete. |
| **R9 — README drift** | Run AC-D8 clean-clone walkthrough before final commit; update README in same PR as any setup change. |
| **R10 — Concurrent updates** | Status endpoint reads current status from DB at write time; on 400 `INVALID_TRANSITION`, frontend refetches ticket detail to refresh `validNextStates` and current status. |

### Drift prevention — concrete rule

```
Backend:  ticketStatus.js  →  status route  →  validNextStates in responses
Frontend: API response     →  dropdown options (no local transition map)
```

If I ever add a `ALLOWED_TRANSITIONS` constant in the frontend, it is a smell — delete it and use the API.

---

## Stretch addendum (pre-build scope lock)

**Date:** 2026-07-23  
**Context:** Core implementation is largely in place, but the acceptance audit still has open items (UI not verified end-to-end, missing integration tests for 404/comment/assignee paths, `test-strategy.md` drift, `GET /api/health` undocumented). Stretch work starts only after this addendum — **no Stretch code until Core gaps above are closed or explicitly deferred in the same PR.**

### Stretch items we **will** attempt

| Item | Why (given time left) |
|------|------------------------|
| **Unit + edge-case tests** | Highest ROI. Directly closes known Core test gaps (AC-11, AC-T5–T7): 404 on status PATCH, invalid `assignedTo`, comment validation. Low risk, no product-model change, strengthens submission evidence. |
| **Docker + CI** | Dev environment blocked us during AC verification (MongoDB/Docker not running locally). A `docker-compose.yml` for MongoDB + API (+ optional frontend) and a minimal GitHub Actions workflow running `npm test` improve reproducibility for AC-D1/D8 without rewriting the app. |
| **OpenAPI / Swagger docs** | Small, doc-only win. Serves live API reference from implemented routes, closes the `GET /api/health` documentation gap (AC-D3), and complements — not replaces — `api-contract.md`. |

### Stretch items we **will not** attempt (this pass)

| Item | Why deferred |
|------|----------------|
| **Richer data model / third entity** | Too much schema, seed, API, and UI surface for remaining time; risks regressions on the state machine. |
| **Full user CRUD + roles** | Contradicts Core spec (seeded users only, no user-management API/UI). Roles are already display-only on seeded users. |
| **Auth + protected routes** | Large cross-cutting change; conflicts with the header user-picker model and would delay closing Core acceptance items. |
| **Priority / assignee filtering + sorting + pagination** | Core already has keyword search and status filter. Pagination/sort UI is a multi-endpoint + frontend project; not worth scope creep before the checklist is green. |
| **Reusable prompt templates** | `ai-prompts/` is already populated for this assessment; further template work does not improve the deliverable. |

### Order of execution

1. **Close remaining Core gaps** — missing tests, doc fixes, clean-clone / UI verification with MongoDB running.  
2. **Stretch: tests** — fill integration coverage holes; update `test-strategy.md` to match `mongodb-memory-server`.  
3. **Stretch: Docker + CI** — compose file for local dev; Actions job for `npm test`.  
4. **Stretch: OpenAPI** — expose `/api/docs` (or equivalent) from existing Express routes; document in README.

**Stop rule:** If Stretch work threatens M7 (Core checklist + green `npm test`), drop OpenAPI first, then trim CI to test-only (no full-stack compose).
