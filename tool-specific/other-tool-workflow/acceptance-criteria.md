# Acceptance Criteria — Core (checklist)

> Eleven Core criteria from the assessment brief, lightly reworded into Given/When/Then checklist form.  
> Tick each box as you verify it. Stretch criteria are not included here.

---

## Core

- [ ] **AC-1 — Seeded users & picker**  
  Given users exist in the database via the seed script, when I open the application, then I can select any seeded user from a picker by name, and there is no UI or API to create, edit, or delete users.

- [ ] **AC-2 — Create tickets**  
  Given a user is selected in the picker, when I submit a new ticket with title, description, and priority (and optionally an assignee), then the ticket is saved with `status` **Open**, `createdBy` set to the selected user, and it appears on the board in the Open column.

- [ ] **AC-3 — Kanban board**  
  Given tickets exist in multiple statuses, when I load the board, then I see exactly five columns (`Open`, `In Progress`, `Resolved`, `Closed`, `Cancelled`) and each ticket card appears only in the column matching its current status.

- [ ] **AC-4 — Ticket detail & field updates**  
  Given I open a ticket's detail view, when I view or edit title, description, priority, or assignee and save, then those fields update in the database and the ticket's `status` is unchanged by the field-update operation.

- [ ] **AC-5 — Status state machine (legal transitions)**  
  Given a ticket in a non-terminal status, when I request each legal transition (`Open`→`In Progress`, `In Progress`→`Resolved`, `Resolved`→`Closed`, `Open`→`Cancelled`, `In Progress`→`Cancelled`), then the backend accepts it, persists the new status, and the ticket moves to the correct board column.

- [ ] **AC-6 — Status state machine (illegal transitions rejected)**  
  Given a ticket in any status, when I request a transition that is **not** in the allowed list (including a same-status no-op or any change from `Closed` or `Cancelled`), then the backend returns **400** with a clear error, the database status is unchanged, and the response indicates the valid next states where applicable.

- [ ] **AC-7 — Comments**  
  Given a ticket exists (including in `Closed` or `Cancelled` status), when I add a comment with a non-empty message as a selected user, then the comment is saved with correct `ticketId` and `createdBy`, appears in the thread oldest-first with author and timestamp, and the input clears without a full page reload.

- [ ] **AC-8 — Search**  
  Given multiple tickets with distinct titles and descriptions, when I enter a keyword that appears in a ticket's title or description, then only matching tickets are shown on the board.

- [ ] **AC-9 — Status filter**  
  Given tickets across several statuses, when I select one or more status filters, then only tickets with those statuses are shown; when search is also active, results match **both** conditions; when all status filters are cleared, tickets in all statuses are visible (still subject to any active search).

- [ ] **AC-10 — Backend validation & persistence**  
  Given invalid write requests (e.g. empty title, invalid priority, unknown user id, empty comment message), when the API processes them, then it returns **400** with a consistent error shape and field-level detail where appropriate; and given the server is restarted after seeding, when I reload the app, then all seeded and user-created data is still present in MongoDB (not held only in memory).

- [ ] **AC-11 — Backend integration tests**  
  Given the Jest + Supertest suite runs against the API, when state machine and status-endpoint tests execute, then all five legal transitions pass, illegal transitions (including same-state) are rejected, a valid status change persists in the database, an invalid change leaves the database unchanged, and a status update on a non-existent ticket returns **404**.

---

## Notes

- Status values use the exact strings from [project-context.md](./project-context.md), including **`In Progress`** (with a space).
- Field names in API JSON follow project-context: `createdBy`, `assignedTo` (user ids), not `createdById` / `assignedToId`, unless you amend project-context first.
- When a future request conflicts with these criteria or project-context, flag it before implementing.
