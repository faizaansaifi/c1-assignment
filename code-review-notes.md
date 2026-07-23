# Code Review Notes

Senior-engineer-style review of the Core implementation (backend + frontend). Findings are from reading the actual code, running tests, and one adversarial API probe — not a lint pass.

---

## AI-Assisted Review Summary

AI was asked to review for: duplicated state-machine logic, missing indexes, inconsistent error envelopes, hardcoded secrets, and fetch-without-loading/error UI.

**Verdict:** The important invariant holds — **transition rules live only in `backend/src/domain/ticketStateMachine.js`** and are invoked from the status controller via `canTransition` / `getValidNextStatuses`. No second transition table in routes, frontend, or Mongoose hooks.

**Indexes:** All indexes promised in `data-model.md` are declared on the Mongoose schemas and synced via `database/schema-or-migrations/init.js`. None are missing from the schema definitions.

**Issues AI flagged (mixed severity):**

| Area | Finding | Severity |
|------|---------|----------|
| State machine | Status **labels** duplicated in 4 places (model enum, domain `STATUSES`, Zod `statusSchema`, frontend `constants/statuses.js`) — not transition edges, but drift risk | Medium |
| Search vs index | Text index exists; `listTickets` uses case-insensitive **regex**, so the text index is unused for search | Low |
| API contract | `serializeTicket()` always attaches `validNextStates`; list response in `api-contract.md` omits it | Low |
| Error shape | Malformed JSON body returns `VALIDATION_ERROR` with **no** `details` | Low |
| Error ordering | `PATCH /api/tickets/:id` validates `assignedTo` user **before** checking ticket exists → 400 `INVALID_USER` on a missing ticket id | Medium |
| Frontend UX | `UserPicker` fetches users with error state but **no loading state** | Low |
| Secrets | `.env` with local `mongodb://` URI exists on disk but is **gitignored**; only `.env.example` is committed | OK |
| Tests | Dual `mongoose` package instances broke the first test run (fixed) | Fixed |

AI did **not** find hardcoded credentials, transition logic in the frontend, or missing compound comment index.

---

## My Review Observations

### State machine — pass, with a maintenance caveat

Transition enforcement is correctly centralized:

```149:159:backend/src/controllers/ticketController.js
    if (!canTransition(currentStatus, requestedStatus)) {
      throw new AppError(
        'INVALID_TRANSITION',
        `Invalid status transition: ${currentStatus} → ${requestedStatus}`,
        400,
        {
          currentStatus,
          requestedStatus,
          validNextStates: getValidNextStatuses(currentStatus),
        }
      );
```

The frontend reads `validNextStates` from API responses only (`TicketDetailPage` status dropdown). `constants/statuses.js` is column/filter labels — not edges.

**Caveat:** `Ticket.js` defines `STATUS_ENUM` separately from `ticketStateMachine.STATUSES`. They match today; nothing enforces that at build time. A typo in one file would not break transitions (Zod + Mongoose would still validate strings) but could cause confusing 400s.

### Indexes — schemas match data-model.md

| Collection | Promised | Present in schema |
|------------|----------|-------------------|
| `users` | `email` unique, `name` | ✓ |
| `tickets` | `status`, text, `createdBy`, `assignedTo` sparse, `createdAt` desc | ✓ |
| `comments` | `{ ticketId, createdAt }`, `createdBy` | ✓ |

**Gap is usage, not definition:** search ignores the text index (see below).

### Search implementation vs documented index

```39:42:backend/src/controllers/ticketController.js
    if (q) {
      const pattern = new RegExp(escapeRegex(q), 'i');
      filter.$or = [{ title: pattern }, { description: pattern }];
    }
```

`data-model.md` documents a text index and `$text` as the preferred path. Regex is explicitly allowed for small datasets, so this is **documented flexibility**, not a bug — but the text index is dead weight until search switches or the index is dropped.

### Error envelope — mostly consistent, two rough edges

All application errors go through `AppError` → `errorHandler` with `{ error: { code, message, details? } }`. `INVALID_TRANSITION` and `INVALID_USER` match `api-contract.md`.

**Rough edges:**

1. **Malformed JSON** (`entity.parse.failed`) — 400 `VALIDATION_ERROR`, message only, no `details`. Clients cannot map a field.
2. **`PATCH` update ordering** — on a non-existent ticket id, sending a bad `assignedTo` returns **400** `INVALID_USER` instead of **404** `NOT_FOUND`, because `assertUserExists` runs before `findById`. Leaks whether a user id is valid when the ticket does not exist. Low risk in a no-auth demo; wrong shape for a real API.
3. **Unknown routes** — `app.js` inline 404 (`"Route not found"`) duplicates `buildErrorBody` logic instead of reusing `errorHandler`. Shape is consistent; maintenance is slightly duplicated.

### Secrets — clean for Core

- `.env` is gitignored (verified).
- `.env.example` uses a placeholder local URI without credentials — acceptable.
- No API keys, tokens, or production connection strings in source, tests, or committed docs.
- Seed data mentions "Password reset" as ticket **title** text only — not a credential.

### Frontend loading / error states

| Component | Fetches? | Loading | Error |
|-----------|----------|---------|-------|
| `BoardPage` | `GET /tickets` | ✓ skeleton + "Loading…" | ✓ `ErrorBanner` + retry |
| `TicketDetailPage` | `GET /tickets/:id`, `GET /users` | ✓ drawer loading | ✓ load error + retry; users load error inline |
| `CreateTicketModal` | `GET /users` on open | ✗ | ✓ assignee load error |
| `UserPicker` | `GET /users` on mount | ✗ | ✓ hint under select |
| `StatusFilter`, `TicketCard` | No | — | — |

`UserPicker` and create-modal assignee dropdown show an empty "Select user…" while the request is in flight. Not a crash, but a polish gap — user can open create before users arrive.

### API response shape drift (list)

`serializeTicket()` always adds `validNextStates`. List endpoint example in `api-contract.md` does not include it. Harmless for the board (ignored), but strict contract tests would fail. Extra computation on every list row.

### Tests

36 integration tests pass (`test-results.md`). State machine matrix is thoroughly covered. Validation suite is minimal (3 cases) — acceptable for Core but not exhaustive.

### Positive callouts

- `requireTicketId` correctly maps malformed ids to 404.
- `unwrapTicket` / `unwrapComment` guard against silent undefined mutations.
- `escapeRegex` on search input — avoids ReDoS-style surprises on user input.
- Comments on deleted tickets return 404 (verified adversarially).

---

## Changes Made After Review

These were addressed during the review / hardening pass (not all were blockers):

| Change | File(s) | Why |
|--------|---------|-----|
| Malformed ticket `:id` → 404 instead of 400 | `middleware/requireTicketId.js`, `routes/tickets.js` | Match `api-contract.md` and AC-E7/E8 |
| `INVALID_USER` includes `details[field]` | `controllers/ticketController.js` | Frontend field mapping + contract consistency |
| Response unwrap helpers | `utils/unwrapApi.js`, mutation handlers | Prevent silent success on malformed 200 bodies |
| Centralized form error mapping | `utils/applyApiFormErrors.js` | Fix duplicate banner + field errors on create |
| `NOT_FOUND` closes detail drawer + refetches board | `TicketDetailPage.jsx` | Stale UI when ticket deleted |
| Test setup uses backend `mongoose` singleton | `tests/setup.js` | Fix buffering timeouts (see `debugging-notes.md`) |
| Relaxed missing-title test assertion | `tests/tickets.validation.test.js` | Zod `"Required"` vs `"Title is required"` |

**Not changed (open / accepted):**

- `updateTicket` user-before-ticket check ordering (see Suggestions Rejected).
- Regex search instead of `$text`.
- `validNextStates` on list responses.
- `UserPicker` loading indicator.

---

## Suggestions Rejected (and why)

### 1. Switch `GET /api/tickets?q=` to MongoDB `$text` search

**Suggestion:** Use the text index already defined on `title`/`description` so schema, data model, and query path align.

**Rejected because:** `data-model.md` explicitly allows regex for a small assessment dataset. At seed scale (~10 tickets), regex is correct, simpler, and needs no text-score ranking behavior. Switching would change search semantics (word stemming, stop words) without a user-visible problem. The unused index is acceptable overhead for Core; we'd flip to `$text` if the list grew large.

### 2. Shared `@app/constants` package for status strings across backend and frontend

**Suggestion:** Export `STATUSES` once from `ticketStateMachine.js` (or a shared package) and import in React to eliminate the four-way enum duplication.

**Rejected because:** Core deliberately keeps frontend and backend as separate packages with no shared build step. The frontend must **not** import transition edges — only labels for columns/filters. A shared package adds tooling (path aliases, dual compilation) for a one-week scope. Mitigation today: integration tests lock transition behavior; manual check that `STATUSES` arrays match.

### 3. Reorder `updateTicket` to return 404 before validating `assignedTo`

**Suggestion:** Load ticket first; if missing, return `NOT_FOUND` before `assertUserExists`, so error codes never leak user-id validity on ghost tickets.

**Rejected because:** Edge case not covered by acceptance criteria; demo has no auth and no hostile clients. Reordering is a one-line move but needs a new integration test. Deferred — logged here, not worth delaying merge for Core.

### 4. Add optimistic locking (version field) on status transitions

**Suggestion:** Prevent last-write-wins when two legal transitions race (e.g. `Open` → `In Progress` and `Open` → `Cancelled` concurrently).

**Rejected because:** `requirements-analysis.md` assumes last-write-wins for Core. Adversarial probe confirmed both requests can succeed sequentially; final state is the last write. Correct for scope; locking is a stretch/hardening item.

### 5. Remove `validNextStates` from list serialization

**Suggestion:** Only include `validNextStates` on detail/status responses per `api-contract.md` list example.

**Rejected because:** Single `serializeTicket()` keeps one code path; list payload bloat is negligible at Core scale. Tightening the contract is a docs-or-serializer-flag change we can do if we add strict response snapshot tests later.

---

## Related artifacts

- [debugging-notes.md](debugging-notes.md) — incident-level writeups (mongoose dual instance, 404 id fix, etc.)
- [test-results.md](test-results.md) — last green run
- [test-strategy.md](test-strategy.md) — planned vs deferred coverage
