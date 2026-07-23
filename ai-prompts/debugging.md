# AI Prompts — Debugging

Chronological log of debugging-related prompts and incidents surfaced during the build (including failures discovered while testing or documenting).

---

## Prompt 1 — Write `debugging-notes.md` from real incidents

**Prompt (verbatim summary):**  
Document at least one real thing that went wrong or needed a second pass (failing test, Mongoose surprise, state machine edge case, stale frontend state, etc.). Use structure per issue: Problem, How I Investigated, How AI Helped, What I Validated, Final Fix. Use **real** issues from this conversation — not fabricated. If nothing broke yet, run an adversarial case (e.g. concurrent status updates, comment on deleted ticket) and document that.

**AI response:**  
`debugging-notes.md` with five entries:

1. Dual Mongoose instances in tests (buffering timeout)  
2. Malformed ticket id 400 vs 404  
3. Frontend unguarded `data.ticket` / duplicate `INVALID_USER` UI  
4. Wrong Zod missing-title test assertion  
5. Adversarial probe: comment on deleted ticket (404 OK); concurrent legal PATCHes (last-write-wins, not a bug)

**Accepted as-is:**  
Structure, real stack traces and fixes, adversarial probe as Issue 5.

**Asked to change:**  
None — you requested honesty; incidents were from actual session.

**Rejected outright:**  
Fabricating bugs when none existed — prompt forbade it; adversarial probe used instead for Issue 5.

---

## Incident A — Mongoose buffering timeout (discovered during Prompt: Jest suite)

**Problem:**  
First `npm test` — every test failed with `users.insertOne() buffering timed out after 10000ms`. Suite took ~338s before failing.

**How investigated:**  
Stack trace pointed at `backend/node_modules/mongoose`; compared `tests/setup.js` (`require('mongoose')` from root) vs model imports.

**AI helped:**  
Identified two mongoose singletons in nested `node_modules`; proposed fix to require backend’s mongoose in setup.

**Validated:**  
Re-run: 36/36 in ~9s; fixtures insert successfully.

**Fix:**  
`const mongoose = require('../backend/node_modules/mongoose');` in `tests/setup.js`.

**Your role:**  
Required real test output; did not accept “tests pass” without log.

---

## Incident B — 404 vs 400 for ticket ids (discovered during validation audit)

**Problem:**  
`GET /api/tickets/not-an-id` returned 400 `VALIDATION_ERROR` from Zod; contract expects 404 `NOT_FOUND`.

**How investigated:**  
Route middleware order; manual Supertest; AC-E7/E8 cross-check.

**AI helped:**  
Flagged in validation pass; added `requireTicketId.js`; removed `ticketIdParamsSchema`.

**Validated:**  
Malformed and missing ids both 404; integration tests still pass.

**Fix:**  
`backend/src/middleware/requireTicketId.js` on all `/:id` ticket routes.

**Accepted:**  
Yes — contract-aligned.

---

## Incident C — Missing-title test assertion (discovered during Jest fix pass)

**Problem:**  
```
Expected: ArrayContaining [StringMatching /title/i]
Received: ["Required"]
```

**How investigated:**  
Compared Zod behavior for omitted vs whitespace-only `title`.

**AI helped:**  
Explained missing-field vs empty-string message paths; relaxed test.

**Validated:**  
36/36 green; whitespace-only title still returns `"Title is required"` manually.

**Fix:**  
Assert `details.title` property exists and is non-empty.

---

## Incident D — README walkthrough failures (discovered during documentation prompt)

**Problem:**  
Clean-clone path: `backend:start` failed without separate backend `npm install`; Vite did not read root `.env` for `VITE_API_BASE_URL`.

**How investigated:**  
Ran install and build during README verification; `db:init` failed with `ECONNREFUSED` when MongoDB down (expected).

**AI helped:**  
Added `postinstall` for backend/frontend deps; `envDir: repoRoot` in `vite.config.js`.

**Validated:**  
`npm run frontend:build` passes; README troubleshooting documents MongoDB requirement.

**Fix:**  
`package.json` postinstall; `src/frontend/vite.config.js` envDir.

**Rejected:**  
N/A — fixes applied.

---

## Incident E — MongoDB unavailable during smoke tests (environment)

**Problem:**  
`npm run db:init` and `backend:start` exited with `ECONNREFUSED 127.0.0.1:27017` when Docker/MongoDB not running.

**AI helped:**  
Documented in README troubleshooting; not a code bug.

**Validated:**  
`npm test` works without local MongoDB (memory-server).

**Your acceptance:**  
Expected local dev requirement; tests isolated from real DB.

---

## Background task notifications (session metadata)

Shell task `778777` (`db:init`) exited **1** with `ECONNREFUSED` — consistent with Incident E.  
Shell task `778778` (backend start without MongoDB) showed same connection failure — informed you briefly; no code change required.
