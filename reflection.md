# Reflection

Personal reflection on building the Support Ticket Management System assessment with Cursor (Claude in Agent mode). Based on what actually shipped in this repo, not the original plan on paper.

---

## What I Built

An internal **Support Ticket Management System** — kanban board, ticket detail drawer, create modal, search/filter, and comments — backed by a real MongoDB database and an Express API that enforces ticket status transitions on the server.

The piece I cared most about getting right was the **state machine**: five legal transitions, two terminal states, everything else rejected with `400 INVALID_TRANSITION` and structured error details. Transition logic lives in one pure module (`backend/src/domain/ticketStateMachine.js`); the React UI never hardcodes allowed edges — it reads `validNextStates` from the API.

Around that core I delivered: Mongoose models and indexes, Zod validation, seed data (4 users, 10 tickets, 10 comments), a full frontend with error handling, 36 integration tests, and a documentation set (`api-contract.md`, README, test-strategy, debugging-notes, code-review-notes) that matches the running code.

---

## How I Used AI (across the lifecycle)

| Phase | What I did | What I asked AI to do |
|-------|------------|------------------------|
| **Scaffold** | Defined folder structure and stack | Create repo layout, `.gitignore`, `.env.example`, empty placeholder docs |
| **Context** | Locked domain rules once | Write `project-context.md` as session paste-in source of truth |
| **Analysis** | Framed the real bar (workflow, not CRUD) | `requirements-analysis.md`, expanded `acceptance-criteria.md` |
| **Design** | Contracts before code | `spec.md`, `api-contract.md`, `data-model.md`, `ui-flow.md`, `implementation-plan.md` |
| **Implement** | Phased prompts: DB → machine → API → UI | Models, seed, state machine, Express routes, React board/detail/modal |
| **Harden** | One dedicated audit pass | Validation/error gaps, `requireTicketId`, frontend unwrap helpers |
| **Test** | Mandated integration tier first | `test-strategy.md`, Jest + Supertest + mongodb-memory-server (36 tests) |
| **Review** | Senior-engineer lens, not author cheerleading | `code-review-notes.md` with explicit **rejections** |
| **Ship docs** | Walk README on clean clone | Fix `postinstall`, Vite `envDir`, record `test-results.md` |

I did not use a single “build the whole app” prompt. Each step referenced a named file (“per `api-contract.md`”, “update `design-notes` to match implementation”). Chat history was not the source of truth — the markdown in the repo was.

---

## What AI Helped With Most

1. **Speed on boilerplate** — Express route wiring, Zod schemas, Mongoose model shape, React component scaffolding, and Jest/Supertest setup would have taken much longer by hand.

2. **Contract-first documentation** — Turning `project-context.md` into `spec.md`, `api-contract.md`, and acceptance criteria in consistent language. That chain made later implementation prompts short and precise.

3. **The validation/error pass** — AI grep’d frontend `data.ticket` usage, spotted the 400-vs-404 ticket id mismatch, and proposed `requireTicketId`, `unwrapApi`, and `applyApiFormErrors` as a coherent fix set.

4. **Test matrix generation** — Parameterized legal/illegal transition tables in `tickets.stateMachine.test.js` from the state machine module — 33 cases without hand-writing every `(from, to)` pair.

5. **Debugging narration** — When tests failed with Mongoose buffering timeouts, AI correctly identified dual `mongoose` instances across root and `backend/node_modules` — a subtle monorepo footgun I might have stared at longer alone.

6. **Review as a second pair of eyes** — Flagging unused text index vs regex search, status enum duplication, and missing `UserPicker` loading state — even when I chose not to fix all of them.

---

## What AI Got Wrong

These are **specific** failures from this project, not hypothetical “AI sometimes hallucinates.”

### 1. Dual Mongoose instances in tests (`debugging-notes.md` Issue 1)

AI scaffolded `tests/setup.js` with `require('mongoose')` from the repo root. Models under `backend/src/models/` import mongoose from `backend/node_modules/mongoose`. The test setup connected one singleton; Supertest exercised another. Every test failed with `users.insertOne() buffering timed out after 10000ms` until we pointed setup at `../backend/node_modules/mongoose`.

**Lesson:** AI assumed one `mongoose` package; nested `node_modules` broke that assumption.

### 2. Malformed ticket ids returned 400, not 404 (`debugging-notes.md` Issue 2)

AI’s first backend routing used Zod `ticketIdParamsSchema` on `:id`, which returned `VALIDATION_ERROR` for bad ids. `api-contract.md` and AC-E7/E8 require `NOT_FOUND` — same as a missing document. AI didn’t catch the contract mismatch until a dedicated validation audit prompt.

### 3. Wrong test assertion for missing title (`debugging-notes.md` Issue 4)

AI wrote a test expecting `details.title` to match `/title/i`. Zod returns `"Required"` when the field is **omitted**, and `"Title is required"` only when it’s present but whitespace-only. The API was correct; the test was wrong. AI fixed it after reading the actual response body.

### 4. Speculative content in `project-context.md` (early session)

On the first draft of `project-context.md`, AI added notes like “e.g. Low, Medium, High” and “exact values TBD” on fields the assessment had already specified. I had to correct it: strip speculation, match the brief exactly.

### 5. Stale paths in `design-notes.md`

AI’s design doc referenced `src/backend/`, `services/`, and `isValidTransition` / `validNextStates` while the implementation used `backend/src/`, controllers, and `canTransition` / `getValidNextStatuses`. Documentation drifted from the tree until an explicit “match what’s implemented” pass.

### 6. README assumed single `npm install` was enough

During the README walkthrough, `backend:start` failed until we added `postinstall` to install `backend/` and `src/frontend/` deps. Vite also ignored root `.env` until `envDir` was set in `vite.config.js`. AI’s first README draft would not have worked verbatim on a clean clone.

### 7. Review suggestions I rejected — AI would have “fixed” the wrong things

In `code-review-notes.md` **Suggestions Rejected**, AI recommended switching search to MongoDB `$text`, adding a shared constants package, optimistic locking, and reordering `updateTicket` for stricter 404 ordering. Applying all of those would have added scope and tooling cost for a one-week Core delivery. I pushed back and recorded why — AI’s default is often “more correct in the abstract” rather than “right for this milestone.”

---

## How I Validated AI Output

I treated AI output as **untrusted until proven**:

- **`npm test`** — Required raw terminal output for `test-results.md`, not “all tests pass” summaries. Re-ran after every test fix (36/36 green).
- **`npm run frontend:build`** — Caught a broken `TicketDetailPage` edit during the validation pass.
- **Contract cross-check** — Compared behavior to `api-contract.md` and acceptance criteria (404 vs 400, `INVALID_TRANSITION` details shape).
- **README walkthrough** — Ran install, init, and documented steps; fixed what failed (`postinstall`, Vite env).
- **Adversarial probe** — Comment on deleted ticket; concurrent status PATCHes (`debugging-notes.md` Issue 5).
- **Code review with rejections** — Did not merge every AI suggestion; documented declined items in `code-review-notes.md`.
- **Traceability** — FR/AC → design docs → code → test file names, so I could spot gaps (e.g. only 3 create-validation tests vs full AC-V list).

What I did **not** do: frontend E2E, manual demo on every browser, or CI — honest gaps listed in `pr-description.md`.

---

## What I Would Improve Next

**Product / Stretch (if scope expanded):** Auth, drag-and-drop, ticket/comment delete, pagination, role-based permissions.

**Engineering (same scope, higher quality):**

1. **CI pipeline** — `npm test` on every PR with MongoDB service or memory-server only.
2. **Broader integration tests** — Comment validation, update 404 paths, list query invalid status.
3. **`$text` search** — Use the text index when ticket count justifies it.
4. **UserPicker loading state** — Small UX fix AI flagged and I deferred.
5. **Shared status constants** — Or a codegen step — to prevent four-way enum drift.
6. **Optimistic locking** — If concurrent transitions become a real concern beyond last-write-wins.
7. **Frontend tests** — Vitest for `applyApiFormErrors` and `unwrapApi` at minimum.

**Process:** Run `db:init` + seed + manual smoke in CI or a scripted check — I verified tests without MongoDB locally for much of the doc pass, which is why README troubleshooting for `ECONNREFUSED` matters.

---

## Reusable Workflow (prompts, rules, specs, templates)

### Artifacts to create first (before code)

| File | Role |
|------|------|
| `project-context.md` | Paste at session start; entities, state machine, non-negotiables |
| `spec.md` | Core FRs, in/out of scope |
| `api-contract.md` | Endpoints, errors, response shapes |
| `data-model.md` | Schemas, indexes |
| `acceptance-criteria.md` | Verification checklist |
| `tasks.md` | Ordered execution list |

### Prompt patterns that worked

- “Based on `project-context.md`, write `spec.md` and `tasks.md` — **no Stretch**.”
- “Implement backend per `api-contract.md`; state machine in a **pure module** first.”
- “Audit validation and error handling; fix gaps; update `design-notes.md` to match **implementation**, not the plan.”
- “Write tests per `test-strategy.md`; run `npm test` and paste **real output**.”
- “Review as a senior engineer; include **Suggestions Rejected** with rationale.”
- “Write README; **walk through on a clean clone** and fix anything that fails.”

### Rules / habits

1. **Never free-generate the state machine in the frontend** — API is authoritative.
2. **Flag contradictions** — project-context says to call out conflicts, not silently pick one.
3. **Reject scope creep** — Record declined AI suggestions (locking, `$text`, shared packages).
4. **Docs last or docs synced** — `design-notes` and README drifted when written before or without a sync pass.
5. **One mongoose** — In monorepos, test setup must use the same package instance as app models.
6. **Tests prove persistence** — Integration tests re-read MongoDB after PATCH, not only HTTP response.

### Templates reused across projects

- Error envelope: `{ error: { code, message, details? } }`
- Debugging entry: Problem → Investigated → AI helped → Validated → Fix (`debugging-notes.md`)
- Review entry: AI summary → My observations → Changes made → **Suggestions rejected**
- PR / reflection: Summary, limitations (honest Stretch list), test evidence

### Folder convention

```
tool-specific/other-tool-workflow/   # context, spec, tool-usage-notes
backend/src/domain/                  # pure business rules
tests/                               # integration tests at repo root
.env.example                         # never commit .env
```

This workflow is what I would reuse: **contracts in git, small spec-bound prompts, mandatory test run, explicit rejections, README proof.**

---

## Related artifacts

- [tool-workflow.md](tool-workflow.md) — Full 11-point assessment workflow
- [debugging-notes.md](debugging-notes.md) — Incident-level fixes
- [code-review-notes.md](code-review-notes.md) — Review + rejected suggestions
- [pr-description.md](pr-description.md) — What shipped in this PR
