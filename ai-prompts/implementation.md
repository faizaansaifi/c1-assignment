# AI Prompts — Implementation

Chronological log of build-phase prompts: database, state machine, backend API, frontend, validation hardening, and review fixes applied to code.

---

## Prompt 1 — Database layer

**Prompt (verbatim summary):**  
Implement per `data-model.md`: (1) `backend/src/models/User.js`, `Ticket.js`, `Comment.js` with indexes; (2) `backend/src/config/db.js` using `MONGODB_URI`, clear errors, exit on boot failure; (3) explicit `database/schema-or-migrations/` init script; (4) `database/seed-data/seed.js` — 3–4 users, 8–10 tickets **across every status** including Cancelled and Closed, realistic comments; (5) `database/setup-notes.md` (Docker/local MongoDB, init, seed, persistence verify). Realistic ticket titles, not “Ticket 1”.

**AI response:**  
Mongoose models with indexes and `toJSON` id transform; `connectDB`/`disconnectDB` with masked URI logging; `init.js` with `syncIndexes()`; seed with 4 users, 10 tickets, 10 comments (VPN-themed support scenarios); setup notes with Docker/Homebrew/Atlas.

**Accepted as-is:**  
Model shapes, seed counts, realistic content, explicit init (not “Mongoose auto-only”).

**Asked to change:**  
None on initial implementation.

**Rejected outright:**  
Nothing rejected.

**Validation note:**  
`db:init` / `db:seed` failed locally when MongoDB was not running (`ECONNREFUSED`) — expected; documented in README troubleshooting.

---

## Prompt 2 — Pure state machine module (before routes)

**Prompt (verbatim):**  
Implement `backend/src/domain/ticketStateMachine.js` in isolation: transition map matching exactly the five edges; `canTransition(from, to)` and `getValidNextStatuses(from)`; no Express/MongoDB; unit-testable. Show file and explain data structure choice before wiring routes.

**AI response:**  
Frozen `TRANSITIONS` adjacency map, `canTransition` (rejects same-status), `getValidNextStatuses` (returns copy), exported `STATUSES`. Explained adjacency map vs matrix: five edges, readable, matches project-context table.

**Accepted as-is:**  
Adjacency map structure, function names, exact five transitions from **your** table (not AI-invented).

**Asked to change:**  
None — rules came from your prompt/project-context.

**Rejected outright:**  
N/A — you owned the transition table; AI only encoded it.

---

## Prompt 3 — Full backend API

**Prompt (verbatim summary):**  
Build rest of backend per `api-contract.md`: `app.js`, `server.js`, routes, controllers, Zod/Joi validation middleware, central `errorHandler`. Requirements: 400 + field errors on bad create; status PATCH calls `canTransition()` and returns **409 or whatever api-contract defines** with clear message; case-insensitive search on title/description; combinable filters; no stack traces to client. **After done, list deviations from api-contract.**

**AI response:**  
Express app with CORS, health check, ticket/user routes, Zod schemas, `AppError`, controllers with `assertUserExists`, regex search, `serializeTicket` with `validNextStates`, forbidden `status` on create/PATCH body.

**Accepted as-is:**  
Zod validation, dedicated status route, error envelope, search/filter behavior.

**Asked to change:**  
Used **400** `INVALID_TRANSITION` per api-contract (not 409) — aligned with contract when you reviewed deviations.

**Rejected outright:**  
Nothing rejected on this prompt.

**Known gap (fixed later):**  
Malformed `:id` initially returned 400 via Zod param schema — fixed in validation pass with `requireTicketId`.

---

## Prompt 4 — Frontend board only (sanity check)

**Prompt (verbatim summary):**  
Scaffold Vite React per `ui-flow.md`: `api/client.js`, `BoardPage.jsx` with debounced search, status filter, `GET /api/tickets`, loading/empty/error states, JIRA-like columns, priority badges. **Do not build detail or create yet.**

**AI response:**  
Vite project under `src/frontend/`, fetch client with `ApiError`, `BoardPage` kanban, `StatusFilter`, `TicketCard`, `PriorityBadge`, `ErrorBanner`, `UserPicker`, debounce hook, board CSS.

**Accepted as-is:**  
Kanban columns, debounced search, error banner, phased approach (board first).

**Asked to change:**  
None before detail screen.

**Rejected outright:**  
Building detail/create in same step — explicitly deferred in prompt.

---

## Prompt 5 — Ticket detail drawer

**Prompt (verbatim summary):**  
Build `TicketDetailPage.jsx`: all fields; editable title/description/priority/assignee (`GET /api/users`); status options **only** from backend `validNextStates`; show transition errors clearly; comments oldest-first with author/timestamp; `POST` comment without full page reload.

**AI response:**  
Right drawer with load/save, status dropdown from `validNextStates`, comment form with user guard, integration with `BoardPage` overlay, refetch on mutation.

**Accepted as-is:**  
No hardcoded transitions, drawer UX, comment append to local state.

**Asked to change (validation pass):**  
NOT_FOUND closes drawer and refetches board; `unwrapTicket`/`unwrapComment`; `parseApiFormErrors` for save/comment; users load error hint.

**Rejected outright:**  
Nothing rejected on initial build.

**Bug during session:**  
Broken edit when extracting `mapFieldErrors` — caught by `npm run build`, fixed in same pass.

---

## Prompt 6 — Create ticket modal

**Prompt (verbatim):**  
Build create flow (modal or page per ui-flow) posting to `POST /api/tickets`; inline field errors matching backend — title required under title field, not generic toast.

**AI response:**  
`CreateTicketModal.jsx`: centered modal, form fields, `mapFieldErrors` from API `details`, user picker dependency, priority select, optional assignee.

**Accepted as-is:**  
Modal pattern, inline errors, `createdBy` from header picker.

**Asked to change (validation pass):**  
`applyApiFormErrors` to fix duplicate banner on `INVALID_USER`; `unwrapTicket` before `onCreated`; assignee `getUsers` error hint.

**Rejected outright:**  
Generic toast-only errors for validation — prompt required field-level mapping.

---

## Prompt 7 — Validation & error handling audit

**Prompt (verbatim):**  
Full pass on backend + frontend for validation gaps: missing fields, invalid ObjectId in params, non-existent assignee, comment on missing ticket, frontend assuming success without error checks. **List everything, fix it.** Update `design-notes.md` Validation and Error Handling sections to match implementation.

**AI response:**  
Gap list and fixes: `requireTicketId` middleware; `INVALID_USER` details; `unwrapApi.js`, `applyApiFormErrors.js`; detail drawer NOT_FOUND behavior; design-notes updated.

**Accepted as-is:**  
Most fixes (404 ids, unwrap helpers, doc sync).

**Asked to change:**  
You drove the audit scope — AI executed and documented.

**Rejected outright:**  
None of the fixes rejected; some review suggestions came later and were rejected separately ($text search, etc.).

---

## Prompt 8 — Apply code-review fixes

**Prompt (verbatim):**  
Apply fixes agreed from `code-review-notes.md`; write `review-fixes.md` with before/after per file.

**AI response:**  
Verified seven agreed fixes already in tree; wrote `review-fixes.md`; re-ran `npm test` (36/36). Added `postinstall` and Vite `envDir` during README walkthrough (related hardening).

**Accepted as-is:**  
Documented fixes table; did not apply rejected review items.

**Rejected outright (from review, not this prompt):**  
`$text` search, shared constants package, optimistic locking, `updateTicket` 404 reordering, strip list `validNextStates`, UserPicker loading spinner.

**Why rejected:**  
Scope, tooling cost, or acceptable Core trade-offs — recorded in `code-review-notes.md`.
