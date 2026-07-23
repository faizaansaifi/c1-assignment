# Test Results

Recorded from the final green run of the Core test suite.

**Date:** 2026-07-23  
**Command:** `npm test` (repo root)  
**Runner:** Jest 29 + Supertest, `mongodb-memory-server` (in-memory MongoDB — no real database touched)  
**Environment:** Node.js, macOS

---

## Summary

```
> support-ticket-management@1.0.0 test
> jest --runInBand

PASS tests/tickets.validation.test.js
PASS tests/tickets.stateMachine.test.js

Test Suites: 2 passed, 2 total
Tests:       36 passed, 36 total
Snapshots:   0 total
Time:        8.584 s, estimated 9 s
Ran all test suites.
```

| Metric | Count |
|--------|------:|
| Test suites | 2 |
| Suites passed | 2 |
| Suites failed | 0 |
| Tests total | 36 |
| Tests passed | 36 |
| Tests failed | 0 |

**Result: all tests passing.**

---

## Per-file coverage

### `tests/tickets.stateMachine.test.js` (33 tests)

Proves the ticket status state machine end-to-end through the HTTP API and MongoDB persistence:

- **Legal transitions (5):** `Open`→`In Progress`, `Open`→`Cancelled`, `In Progress`→`Resolved`, `In Progress`→`Cancelled`, `Resolved`→`Closed` — each returns **200**, response body reflects the new status, and a direct DB read confirms persistence.
- **Invalid transitions (20):** Full matrix of every `(from, to)` pair where `canTransition` is false — each returns **400** `INVALID_TRANSITION` with `error.details` matching `api-contract.md` (`currentStatus`, `requestedStatus`, `validNextStates`), and the DB status is unchanged.
- **Highlighted invalid cases:** Explicit checks for `Resolved`→`In Progress` (invalid reverse), all `Closed`→* targets, and all `Cancelled`→* targets (overlapping with the matrix but called out for regression safety).
- **Create default:** `POST /api/tickets` without a `status` field creates a ticket with status **`Open`** in both the API response and the database.

### `tests/tickets.validation.test.js` (3 tests)

Proves basic create-ticket validation and error envelope shape:

- Missing `title` → **400** `VALIDATION_ERROR` with a `details.title` entry.
- Invalid `priority` (`"Urgent"`) → **400** `VALIDATION_ERROR` with a `details.priority` entry.
- Non-existent `createdBy` ObjectId → **400** `INVALID_USER` with `details.createdBy` and the expected message.

---

## Initial failures (resolved)

Two issues blocked the first runs; both are fixed in the current tree:

1. **Mongoose buffering timeouts** — test setup connected a different `mongoose` instance than the backend models. Fixed in `tests/setup.js`.
2. **Missing-title assertion** — test expected a message containing `"title"`; Zod returns `"Required"` for omitted fields. Assertion relaxed to check field presence only.

See [debugging-notes.md](debugging-notes.md) for root cause and fix detail.

---

## How to reproduce

```bash
cd ai-practical-assessment
npm install          # root devDependencies (jest, supertest, mongodb-memory-server)
npm install --prefix backend
npm test
```

No local MongoDB instance or seed data required — tests use `mongodb-memory-server` and create their own fixtures per run.
