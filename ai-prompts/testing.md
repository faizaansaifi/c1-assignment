# AI Prompts — Testing

Chronological log of testing-phase prompts: strategy, implementation, results, and how failures were handled.

---

## Prompt 1 — `test-strategy.md`

**Prompt (verbatim summary):**  
Write `test-strategy.md` with sections: Test Scope, Unit Tests, Component Tests, API/Integration Tests, Edge Case Tests, Tests Not Covered (and why). Be explicit that **mandatory tier** is backend integration tests proving the state machine — every valid transition succeeds, every invalid transition rejected with correct status code. In “Tests Not Covered,” be honest about one-week scope (no full frontend E2E, load testing, etc.).

**AI response:**  
Full strategy doc: mandatory Supertest + memory-server tier; unit tests for `ticketStateMachine.js`; optional component tests; integration tables per endpoint; edge cases; explicit deferrals (E2E, CI, a11y, security fuzzing); success criteria checklist.

**Accepted as-is:**  
Mandatory integration focus, honest “not covered” section, test DB isolation notes.

**Asked to change:**  
None on strategy doc itself.

**Rejected outright:**  
Nothing rejected — strategy set scope before coding tests.

---

## Prompt 2 — Implement Jest suite + run for real output

**Prompt (verbatim):**  
Using Jest + Supertest + **mongodb-memory-server** (do not touch real DB), write:

- `tests/tickets.stateMachine.test.js` — every valid transition persists; every invalid transition rejected with api-contract error shape; minimum highlights: `Closed`→*, `Cancelled`→*, `Resolved`→`In Progress`; create defaults to `Open`.
- `tests/tickets.validation.test.js` — a couple of create-ticket 400 cases.

Then **run the full suite and paste the real result** — do not summarize.

**AI response:**  
Created `jest.config.js`, `tests/setup.js`, `tests/helpers.js`, parameterized legal/illegal transition matrices (33 + 3 tests), root `npm test` script. First run: **all failures** — Mongoose buffering timeouts (dual mongoose instances). Fixed `tests/setup.js` to use `backend/node_modules/mongoose`. Second run: validation test failed on missing-title message (`"Required"` vs `/title/i`). Relaxed assertion. Third run: **36/36 passed** — pasted raw output.

**Accepted as-is:**  
Test structure, full invalid matrix, memory-server isolation, parameterized `test.each` tables.

**Asked to change:**  
- Mongoose singleton fix in setup (required for any test to run).  
- Missing-title assertion: check `details.title` exists, not message substring.  
- You explicitly required **raw** `npm test` log, not AI summary — enforced again in `test-results.md` prompt.

**Rejected outright:**  
Nothing rejected from test design.

**First-run failure (important for reviewers):**  
```
MongooseError: Operation `users.insertOne()` buffering timed out after 10000ms
```
Root cause: root `mongoose` connected in setup, models used `backend/node_modules/mongoose`. Documented in `debugging-notes.md` Issue 1.

---

## Prompt 3 — `test-results.md`

**Prompt (verbatim):**  
Summarize the actual test run: suite/test counts, pass/fail, short note per file on what it proves. If anything failed and was fixed, mention briefly and point to `debugging-notes.md`.

**AI response:**  
`test-results.md` with embedded raw output block, metrics table (2 suites, 36 tests, 0 failures), per-file coverage notes, pointer to debugging-notes for Mongoose and title assertion fixes, reproduce instructions.

**Accepted as-is:**  
Format and cross-links.

**Asked to change:**  
None.

**Rejected outright:**  
Replacing raw output with summary only — you wanted both.

---

## Testing outcomes tied to acceptance criteria

| Test file | Maps to |
|-----------|---------|
| `tickets.stateMachine.test.js` | AC-5, AC-6, AC-11, AC-T1–T4, AC-E1–E6 |
| `tickets.validation.test.js` | AC-V1, AC-V6, AC-T6 (partial — not full AC-V matrix) |

**Not yet automated (honest gap):**  
Most AC-V* and AC-E* paths beyond state machine and three create cases; frontend E2E; manual acceptance sign-off remains yours.
