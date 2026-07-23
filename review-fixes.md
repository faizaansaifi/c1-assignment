# Review Fixes

Fixes applied from [code-review-notes.md](code-review-notes.md) § **Changes Made After Review**. Items listed under **Suggestions Rejected** were intentionally left unchanged.

---

| # | File(s) | Before → After |
|---|---------|----------------|
| 1 | `backend/src/middleware/requireTicketId.js` (new), `backend/src/routes/tickets.js` | Malformed ticket `:id` in route params returned **400** `VALIDATION_ERROR` from Zod → **404** `NOT_FOUND` via dedicated middleware on all `/:id` ticket routes. |
| 2 | `backend/src/controllers/ticketController.js` | `INVALID_USER` responses had `message` only → include `details[fieldName]` array for frontend field mapping. |
| 3 | `src/frontend/src/utils/unwrapApi.js` (new), `CreateTicketModal.jsx`, `TicketDetailPage.jsx` | Mutations used `data.ticket` / `data.comment` blindly → `unwrapTicket()` / `unwrapComment()` throw if success body is missing expected keys. |
| 4 | `src/frontend/src/utils/applyApiFormErrors.js` (new), `CreateTicketModal.jsx`, `TicketDetailPage.jsx` | Duplicated/inconsistent form error handling (duplicate banner on `INVALID_USER`) → shared `applyApiFormErrors` / `parseApiFormErrors` helpers. |
| 5 | `src/frontend/src/pages/TicketDetailPage.jsx` | `NOT_FOUND` on load or mutation left stale drawer open → close drawer and refetch board via `onClose` + `onTicketUpdated`. |
| 6 | `tests/setup.js` | Test setup connected root `mongoose` while models used `backend/node_modules/mongoose` → setup imports backend mongoose singleton (fixes buffering timeouts). |
| 7 | `tests/tickets.validation.test.js` | Missing-title test expected message matching `/title/i` → assert `details.title` exists (Zod returns `"Required"` for omitted fields). |

---

## Verification

```text
Test Suites: 2 passed, 2 total
Tests:       36 passed, 36 total
```

Command: `npm test` from repo root.

---

## Not applied (per review)

- `$text` search instead of regex
- Shared status constants package
- `updateTicket` 404-before-user-check reordering
- Optimistic locking on status transitions
- Removing `validNextStates` from list responses
- `UserPicker` loading indicator

See **Suggestions Rejected** in [code-review-notes.md](code-review-notes.md).
