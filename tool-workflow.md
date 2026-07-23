# Tool Workflow

How Cursor was used to deliver the Support Ticket Management System assessment. This reflects the actual sequence of prompts and work across the project — not a generic “best practices for AI coding” checklist.

---

## 1. Primary AI tool

**Cursor** (Agent mode), with the repo open as the workspace. The agent read and edited files directly, ran shell commands (`npm install`, `npm test`, `npm run build`), and iterated when commands failed (e.g. MongoDB connection refused, Jest buffering timeouts).

No secondary AI tools were used for code generation. Documentation and tests were produced in the same Cursor sessions as the application code.

---

## 2. How I give context

Context was **layered and persistent**, not one-shot prompts:

1. **`tool-specific/other-tool-workflow/project-context.md`** — Written early and intended to be pasted at the top of new sessions. It locks entities, field names, the five legal status transitions, terminal states, stack, and non-negotiables (backend validation, no secrets, real MongoDB).

2. **Downstream docs chained from that source** — `spec.md`, `tasks.md`, `requirements-analysis.md`, `acceptance-criteria.md`, `implementation-plan.md`, `data-model.md`, `api-contract.md`, `ui-flow.md`, and `design-notes.md` were produced in order so later prompts could say “per api-contract” instead of re-explaining the domain.

3. **Pointed prompts for implementation** — e.g. “build backend per api-contract,” “audit validation and error handling,” “write tests per test-strategy.” The agent was directed to read existing files rather than invent parallel conventions.

4. **Correction when the agent drifted** — e.g. design-notes originally referenced `src/backend/` and `isValidTransition`; implementation used `backend/src/` and `canTransition`. Follow-up passes aligned docs and code.

I did **not** rely on Cursor’s memory alone across long gaps; the markdown artifacts *are* the context strategy.

---

## 3. Requirement analysis

Before coding, I had the agent produce **`requirements-analysis.md`**: first-person “my understanding,” functional requirements tables, assumptions (priority enum, optional assignee, `In Progress` spacing, last-write-wins concurrency), open questions for a PO, and edge-case tables (state machine, validation, errors).

That document framed the real assessment bar: **workflow correctness**, not CRUD with a status dropdown. The state machine was called out as the piece that fails in demos when transitions are client-side or bypassable via `PATCH`.

Acceptance criteria were expanded beyond the brief’s 11 Core items into **Validation**, **Error Handling**, **Testing**, and **Documentation** sections so nothing implied by the brief was left implicit.

---

## 4. Planning and design

Planning was explicit and file-based:

- **`implementation-plan.md`** — Phased build order: database → API skeleton → **state machine before general frontend** → CRUD → UI → search/filter → tests/docs.
- **`data-model.md`** + **`api-contract.md`** — Canonical schemas, indexes, endpoints, error envelope, and `validNextStates` response shape before handlers were written.
- **`ui-flow.md`** — Board, drawer, modal, and error surfaces agreed before React components.
- **`tasks.md`** — Checkbox task list by area (database, backend, state machine, frontend, validation, testing, docs).

Design decision: **one pure module** (`backend/src/domain/ticketStateMachine.js`) for transitions; dedicated `PATCH /api/tickets/:id/status`; forbid `status` on create and field-update. Frontend consumes `validNextStates` only.

---

## 5. Code generation

Implementation was **incremental prompts**, not “build the whole app”:

| Phase | Prompt / focus |
|-------|----------------|
| Scaffold | Repo structure, `.gitignore`, `.env.example`, placeholder docs |
| Database | Mongoose models, `db:init`, `db:seed`, `setup-notes.md` |
| State machine | Pure `canTransition` / `getValidNextStatuses` module |
| Backend | Express app, Zod validation, controllers, error middleware |
| Frontend | Board, detail drawer, create modal, user picker, API client |
| Hardening | Full validation/error-handling audit with fixes |
| Tests | Jest + Supertest + mongodb-memory-server; state machine matrix |
| Docs | README walkthrough, `test-results.md`, `debugging-notes.md`, review artifacts |

I let the agent generate boilerplate (routes, schemas, component structure) but **steered critical paths** — state machine first, no transition table in React, 404 for bad ticket ids (not 400).

---

## 6. Validating AI output

I did not treat generated code as correct until checked:

- **`npm run frontend:build`** after UI changes (caught a broken `TicketDetailPage` edit during the validation pass).
- **`npm test`** after the test suite was added — first run failed (dual Mongoose instances); fixed and re-ran to 36/36 green.
- **Manual reasoning against contracts** — e.g. malformed `:id` should be 404 per `api-contract.md`; agent initially used Zod param validation → 400; follow-up added `requireTicketId`.
- **README walkthrough** — exposed missing `postinstall` (backend deps not installed) and Vite not reading root `.env`; both fixed before the README was finalized.
- **Adversarial probe** — comment on deleted ticket, concurrent status PATCHes; documented in `debugging-notes.md`.

When the agent summarized test output, I asked for the **raw `npm test` log**, not a paraphrase.

---

## 7. Testing

Testing strategy was written first (`test-strategy.md`): **mandatory tier** = backend integration tests proving every legal transition persists and every illegal transition returns 400 `INVALID_TRANSITION` with the contract error shape.

Implementation:

- `tests/tickets.stateMachine.test.js` — 33 cases (5 legal + full invalid matrix + highlighted reverse transition)
- `tests/tickets.validation.test.js` — create-ticket 400 cases
- `tests/setup.js` — `mongodb-memory-server`; backend `mongoose` singleton (lesson from debugging)

Results recorded in `test-results.md`. I explicitly scoped **out** full E2E and load tests in the strategy — honest scope for one week.

---

## 8. Debugging

When something broke, I asked for **documentation, not just fixes**:

- **`debugging-notes.md`** — Per issue: Problem, How I Investigated, How AI Helped, What I Validated, Final Fix. Real entries: dual Mongoose in tests, 404 vs 400 for ticket ids, frontend assuming `data.ticket` without checks, Zod `"Required"` vs custom title message.

The agent ran failing commands and iterated (e.g. test assertion relaxed after inspecting actual Zod output). I validated fixes by re-running the full suite.

---

## 9. Code review

I requested a **senior-engineer-style review** (not author self-praise): duplicated state-machine logic, indexes, error shapes, secrets, loading/error UI.

Output: **`code-review-notes.md`** with AI summary, my observations, changes made, and **Suggestions Rejected** — e.g. switch to `$text` search, shared constants package, optimistic locking, reordering `updateTicket` checks. I deliberately **did not** apply every suggestion; rejected items are recorded with rationale.

Agreed fixes are listed in **`review-fixes.md`** (before/after, files touched). Some were already implemented during the earlier validation pass; review formalized them.

---

## 10. What I avoid sharing with AI

- **Secrets and credentials** — No real `MONGODB_URI` with passwords, API keys, or tokens in prompts. Only `.env.example` placeholders in the repo.
- **Unrelated employer or customer data** — Prompts stayed within the fictional internal support domain and seed data.
- **“Just ship it” on the state machine** — I did not ask the agent to inline transition rules in routes or the frontend to save time; that was the core assessment signal.
- **Blind acceptance of summaries** — Especially test results and “all gaps fixed” claims; I required raw command output and file-level verification.

Workspace rules (branch safety, no force-push, minimal diff) were followed via Cursor rules, not pasted into every prompt.

---

## 11. How I would reuse this workflow

On a similar full-stack project:

1. **Write `project-context.md` first** — Single source of truth; paste at session start.
2. **Contract before code** — `api-contract.md` + `data-model.md` + acceptance criteria before implementation prompts.
3. **Implement highest-risk logic in isolation** — State machine as a pure module + tests before UI polish.
4. **Dedicated validation/error pass** — One prompt to audit backend + frontend error paths after “it works” demos.
5. **Integration tests on real app + memory DB** — Prove HTTP + persistence, not only unit tests on pure functions.
6. **Review with explicit rejections** — Record what I chose *not* to do and why; prevents scope creep and documents judgment.
7. **README last** — Walk through setup on a clean clone; fix what fails (postinstall, env paths, etc.).

For Cursor specifically: **small, ordered prompts** tied to named files outperform one mega-prompt; **keep context in the repo** so any session (or reviewer) can reconstruct intent without chat history.

---

## Related artifacts

| File | Role |
|------|------|
| [tool-specific/other-tool-workflow/project-context.md](tool-specific/other-tool-workflow/project-context.md) | Session paste-in context |
| [implementation-plan.md](implementation-plan.md) | Build order |
| [debugging-notes.md](debugging-notes.md) | Incident log |
| [code-review-notes.md](code-review-notes.md) | Review + rejected suggestions |
| [test-strategy.md](test-strategy.md) / [test-results.md](test-results.md) | Test plan and last run |
