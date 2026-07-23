# Requirement Analysis

## Selected Project Option

**Support Ticket Management System** — full-stack internal tool for tracking support issues through a defined lifecycle.

| Layer | Choice |
|-------|--------|
| Frontend | React + Vite |
| Backend | Node.js + Express |
| Database | MongoDB + Mongoose |
| Backend tests | Jest + Supertest |

Core scope only. Stretch features (auth, drag-and-drop, ticket delete, pagination, etc.) are deferred unless time allows.

---

## My Understanding

This is not a generic CRUD app with a status dropdown bolted on. The brief is really asking whether I can model a **constrained workflow** correctly end-to-end: the UI should feel like a lightweight internal kanban board, but the **rules of movement** live on the server and cannot be bypassed.

The signature judgment piece is the **status state machine**. Most of the rest — create a ticket, edit a title, post a comment, filter a list — is straightforward once you have basic API hygiene. What separates a careless implementation from a correct one is whether status changes are treated as first-class domain logic or as just another field you PATCH. A naive approach lets the client send `status: "Closed"` on create or on a general update, or exposes all five statuses in a dropdown regardless of current state. That "works" in a demo and breaks the moment someone skips `In Progress`, re-opens a `Closed` ticket, or posts a same-status update that silently succeeds. The exercise is designed to catch that: five legal edges, two terminal states, everything else rejected with a **clear, structured error** that tells the client what *was* allowed.

I'm also reading the user model as intentionally thin. There is no login and no user-admin UI — just seeded users and a picker so `createdBy` / comment authorship is meaningful without building identity management. That keeps scope focused on tickets, transitions, and validation.

Finally, persistence matters: this must be real MongoDB data that survives a restart, with backend validation on every write. The frontend can guide the user (e.g. only show valid next statuses), but it is not the authority.

---

## Functional Requirements

### Users

| ID | Requirement |
|----|-------------|
| FR-U1 | Users are loaded via a database seed script; no runtime user registration. |
| FR-U2 | API exposes a read-only list of users for the frontend picker (`GET /api/users`). |
| FR-U3 | UI user picker sets the acting user; their `id` is sent as `createdBy` on ticket create and comment create. |
| FR-U4 | UI blocks ticket create and comment create when no user is selected, with a clear message. |
| FR-U5 | No API or UI for creating, updating, or deleting users. |

### Tickets — create & list

| ID | Requirement |
|----|-------------|
| FR-T1 | Create ticket with `title`, `description`, `priority`, optional `assignedTo` (user `id`). |
| FR-T2 | Server sets `status` to `Open`, `createdBy` from request, `createdAt` / `updatedAt` on create. |
| FR-T3 | Kanban board with exactly five columns: `Open`, `In Progress`, `Resolved`, `Closed`, `Cancelled`. |
| FR-T4 | Each ticket card appears only in the column matching its `status`. |
| FR-T5 | Card shows at minimum: id (or short id), title, priority, assignee indicator (or unassigned). |

### Tickets — search & filter

| ID | Requirement |
|----|-------------|
| FR-T6 | Keyword search matches `title` and `description` (case-insensitive; prefer server-side query param). |
| FR-T7 | Status filter supports one or more selected statuses. |
| FR-T8 | Active search and status filter combine with **AND** logic. |
| FR-T9 | Clearing all status filters shows tickets in all statuses (still subject to active search). |

### Tickets — detail & field update

| ID | Requirement |
|----|-------------|
| FR-T10 | Detail view shows title, description, priority, status, assignee, creator, `createdAt`, `updatedAt`. |
| FR-T11 | User can edit title, description, priority, `assignedTo` and save. |
| FR-T12 | Field update must **not** change `status` (separate status endpoint). |
| FR-T13 | Field updates allowed even when ticket is `Closed` or `Cancelled`. |

### Tickets — status transitions (state machine)

| ID | Requirement |
|----|-------------|
| FR-T14 | Status changes only via dedicated endpoint (e.g. `PATCH /api/tickets/:id/status`). |
| FR-T15 | Legal transitions only: `Open`→`In Progress`, `In Progress`→`Resolved`, `Resolved`→`Closed`, `Open`→`Cancelled`, `In Progress`→`Cancelled`. |
| FR-T16 | `Closed` and `Cancelled` are terminal — no further transitions. |
| FR-T17 | Any other transition (including same-status no-op) returns HTTP 400 with explicit error. |
| FR-T18 | UI status control shows only valid next states (ideally from API `validNextStates`). |
| FR-T19 | After legal transition, ticket moves to correct column without full page reload. |

### Comments

| ID | Requirement |
|----|-------------|
| FR-C1 | List comments for a ticket, oldest first, with author name and `createdAt`. |
| FR-C2 | Add comment with non-empty `message`; server sets `ticketId`, `createdBy`, `createdAt`. |
| FR-C3 | Comments are create-only (no edit/delete in Core). |
| FR-C4 | Comments allowed on tickets in **any** status, including `Closed` and `Cancelled`. |
| FR-C5 | After successful post, input clears and comment appears without full page reload. |

---

## Non-Functional Requirements

| ID | Requirement |
|----|-------------|
| NFR-1 | Status transitions enforced in a **single pure state machine module** on the backend, importable by routes and tests without Express coupling. |
| NFR-2 | All write endpoints validate request shape, enums, and referential integrity server-side. |
| NFR-3 | Consistent JSON error envelope: `{ error: { code, message, details? } }`. |
| NFR-4 | Invalid transitions return 400 with `currentStatus`, `requestedStatus`, `validNextStates` in `details`. |
| NFR-5 | Data persists in MongoDB; survives backend restart (no in-memory store for the running app). |
| NFR-6 | No secrets committed; `.env.example` only for configuration templates. |
| NFR-7 | Backend integration tests (Jest + Supertest) cover state machine and critical API paths. |
| NFR-8 | README documents local setup: install, env, seed, run frontend + backend, run tests. |

---

## Assumptions

| Item | Assumption | Risk if wrong |
|------|------------|---------------|
| `priority` values | `Low`, `Medium`, `High` — validated on backend | Need PO to confirm allowed set |
| `assignedTo` | Optional; unset/null means unassigned | Brief lists field as user `id` but doesn't say required |
| Status filter | Multi-select chips | Single-select would change UX |
| Search scope | Title + description only | PO might want id or comment search |
| Search/filter location | Server-side on `GET /api/tickets` | Client-side acceptable for tiny datasets but weaker |
| `createdBy` on create | Client sends selected user id; no auth token | Trust model is demo-only |
| Comment on terminal tickets | Allowed | Some systems lock threads on close |
| Field edit on terminal tickets | Allowed | Some systems freeze closed tickets |
| Re-open workflow | Not allowed — not in state machine | PO might want `Closed`→`Open` in Stretch |
| Concurrent updates | Last write wins for field updates; status race handled pragmatically | May need optimistic locking in production |
| User `role` | Display/seed only; no permission gating in Core | Roles might imply who can cancel |
| Ticket/comment delete | Out of scope | Orphan handling if delete added later |
| Status string format | Exact labels including space in `In Progress` | Mismatch breaks machine if stored as `InProgress` |
| MongoDB `_id` | Exposed as `id` in JSON API | Convention choice, must be consistent |

---

## Clarifications (questions for a product owner)

1. **`priority` enum** — Confirm the exact allowed values (`Low` / `Medium` / `High` only, or others like `Urgent`)?

2. **Unassigned tickets** — Can `assignedTo` be omitted/null on create and cleared on update ("Unassigned"), or must every ticket have an assignee?

3. **Commenting on closed/cancelled tickets** — I'm assuming comments stay open on terminal statuses (post-mortems, reopen requests). Should closed tickets be comment-locked?

4. **Editing closed/cancelled tickets** — Can title/description/priority still be edited after closure, or should terminal tickets be read-only except for comments?

5. **Who can cancel?** — Any internal user via the picker, or should `role` restrict who can move to `Cancelled`?

6. **Search behavior** — Partial word match, full substring, or whole-field? Should search also match ticket `id`?

7. **Empty search / empty filter** — When search box is cleared, show all (subject to status filter)? When no status chips selected, show all statuses?

8. **Same-status transition** — Confirm rejecting `Open`→`Open` with 400 (not silently succeeding)?

9. **Invalid `status` on create** — If client sends `status` in POST body, ignore and force `Open`, or reject the request?

10. **`status` in field PATCH** — Strip silently or return 400 if client includes `status` on general update?

11. **Seed idempotency** — Should re-running seed wipe and reload, upsert, or skip if data exists?

12. **User picker persistence** — Should selected user survive page refresh (localStorage), or reset each session?

---

## Edge Cases

### Status state machine

| Case | Expected behavior | Common mistake |
|------|-------------------|----------------|
| `Open` → `Closed` | **Reject** — must go through `In Progress` → `Resolved` | Letting dropdown jump to terminal state |
| `Open` → `Resolved` | **Reject** | Skipping work-in-progress |
| `In Progress` → `Open` | **Reject** — no backward transition | Treating status as freely editable |
| `In Progress` → `Closed` | **Reject** — must resolve first | Confusing Closed with Cancelled |
| `Resolved` → `Open` / `In Progress` | **Reject** — no re-open in Core | "Helpful" reopen shortcut |
| `Resolved` → `Cancelled` | **Reject** | Extra edge not in machine |
| `Closed` → anything | **Reject**; `validNextStates` = `[]` | Empty dropdown still submits |
| `Cancelled` → anything | **Reject** | Same |
| Same-status transition (`Open`→`Open`) | **Reject** with 400 | No-op treated as success |
| `status` in `POST /api/tickets` body | Force `Open` or reject — must not honor client status | Client sets initial state |
| `status` in `PATCH /api/tickets/:id` body | Must not change status; strip or 400 | Bypass via field update |
| Status string typo (`InProgress` vs `In Progress`) | Validation failure — enums must match exactly | Machine never matches |
| Unknown status value in PATCH | 400 validation error | Passes through to DB |
| Transition on non-existent ticket id | 404 `NOT_FOUND` | 500 or generic error |
| Transition after ticket deleted (if delete added later) | 404 | Orphan transition |

### Concurrent status updates

| Case | Expected behavior | Common mistake |
|------|-------------------|----------------|
| Two users transition same ticket simultaneously | Read current status at write time; second request validates against **latest** DB state — one succeeds, one gets `INVALID_TRANSITION` if state already changed | Stale in-memory status in service |
| User A moves `Open`→`In Progress` while User B moves `Open`→`Cancelled` | One wins; the other fails if status no longer `Open` | Both succeed with last write |
| User transitions while another edits title | Both can succeed independently if operations are separate endpoints | Locking entire ticket unnecessarily (acceptable for assessment: last write wins on fields) |
| UI shows stale `validNextStates` after another tab changed status | Next transition attempt gets 400; UI should refresh detail on error | UI never recovers from race |

### Validation — tickets

| Case | Expected behavior | Common mistake |
|------|-------------------|----------------|
| Empty `title` (`""`) | 400 with field error | Mongoose `required` without trim |
| Whitespace-only title (`"   "`) | 400 — treat as empty after trim | Whitespace passes validation |
| Empty `description` | 400 | Description optional in some apps — here required |
| Whitespace-only description | 400 after trim | Same |
| Missing `priority` | 400 | Defaults to `Medium` silently |
| Invalid `priority` (e.g. `"Urgent"`) | 400 | Stored as free text |
| `createdBy` missing | 400 | Anonymous tickets |
| `createdBy` references non-existent user id | 400 `INVALID_USER` | FK missing or 500 |
| `assignedTo` references non-existent user | 400 `INVALID_USER` | Orphan reference in DB |
| `assignedTo` omitted or null | Accept — unassigned ticket | Requiring assignee |
| `assignedTo` empty string `""` | 400 or coerce to null — must not store invalid id | Empty string passes |
| Extremely long title/description | 400 or schema max length — define limit | No limit → DB/UI breakage |
| XSS in title/description | Store as plain text; escape on render in React | `dangerouslySetInnerHTML` |
| PATCH with only unknown fields | 400 or ignore per strict schema | Silent no-op |
| PATCH on non-existent ticket | 404 | 200 with null |

### Validation — comments

| Case | Expected behavior | Common mistake |
|------|-------------------|----------------|
| Empty `message` | 400 | Empty comments in thread |
| Whitespace-only message | 400 after trim | `"   "` saved |
| Comment on non-existent `ticketId` | 404 | 500 or dangling comment |
| `createdBy` missing / invalid user | 400 | Orphan author |
| Very long message | 400 or max length | Unbounded document size |
| Comment on `Closed` ticket | **Allow** — per spec | UI disables input incorrectly |
| Comment on `Cancelled` ticket | **Allow** | Same |
| No user selected in UI | Block submit client-side; if API called anyway, 400 | Server accepts without author |

### Search & filter

| Case | Expected behavior | Common mistake |
|------|-------------------|----------------|
| Search matches no tickets | Empty board (or empty columns) with clear empty state — not an error | 404 or crash |
| Search with only whitespace | Treat as no search / ignore trim-empty | Search `""` returns nothing |
| Search special regex chars (`.`, `*`, `(`) | Literal match or escaped regex — no server error | ReDoS or 500 from bad regex |
| Case mismatch (`"billing"` vs `"Billing"`) | Case-insensitive match | Case-sensitive miss |
| Keyword only in description | Ticket appears | Title-only search |
| Status filter with zero chips selected | Show all statuses (AND with search only) | Show none |
| Status filter + search, no overlap | Empty result set | Shows unfiltered tickets |
| Filter `Closed` only while ticket is open in detail panel | Panel can still show open ticket; board filter hides it | Inconsistent state confuses user — acceptable if panel stays open |
| SQL/NoSQL injection in `search` param | Parameterized query / escaped | Raw string concat in query |

### Users & picker

| Case | Expected behavior | Common mistake |
|------|-------------------|----------------|
| Seed not run — zero users | Picker empty; create/comment blocked | Crash on load |
| Picker user deleted from DB manually | Create with stale id → `INVALID_USER` | Trust client cache |
| `role` field | Informational in Core — no gating unless PO says otherwise | Over-building RBAC |

### Persistence & infrastructure

| Case | Expected behavior | Common mistake |
|------|-------------------|----------------|
| Backend restart | All tickets/comments/users still in MongoDB | In-memory fallback |
| MongoDB down on startup | Server fails fast with clear log; not silent empty board | Hang or empty responses |
| Seed run twice | Document chosen behavior (upsert vs duplicate) | Duplicate users/tickets |
| Invalid `MONGODB_URI` | Startup error | Committed credentials in repo |
| `updatedAt` on comment create | Comments have `createdAt` only — ticket `updatedAt` may or may not bump; decide consistently | Inconsistent timestamps |

### API & error handling

| Case | Expected behavior | Common mistake |
|------|-------------------|----------------|
| Malformed JSON body | 400, not 500 | Unhandled parse error |
| Wrong `Content-Type` | 400 or 415 | Ignored body |
| Invalid ticket id format (not ObjectId if using Mongo ids) | 404 or 400 consistently | 500 cast error |
| Backend unreachable from frontend | Distinct network error UI | Generic "validation failed" |
| Transition error in UI | Show server message + `validNextStates` | Toast with "Error" only |

### UI consistency

| Case | Expected behavior | Common mistake |
|------|-------------------|----------------|
| Card clicked while filter hides it | Detail may still open from prior selection — refresh list on filter change | Stale panel |
| Create ticket without assignee | Card shows unassigned indicator | Broken avatar |
| Status changes while detail open | Panel and board both update | Card in wrong column until refresh |
| All columns empty after filter | Show empty columns, not hide grid | Layout collapse / confusion |
