# UI Flow

Jira-board–inspired internal support ticket UI. Single-page app: the **board is home**; detail and create are overlays (drawer + modal) so context is never lost.

**Design principles:**
- Server is authoritative — especially for status transitions (`validNextStates` from API only).
- Compact information density on cards; full detail in a side panel.
- Inline validation on forms; distinct styling for network vs validation vs transition errors.

---

## Navigation map

```
┌─────────────────────────────────────────────────────────────┐
│  App shell (always visible on board page)                   │
│  [Logo]  Support Tickets    [User picker ▼]  [+ New Ticket] │
├─────────────────────────────────────────────────────────────┤
│  Board view (default route "/")                             │
│    ├─ click card ──────────► Ticket detail drawer (right)   │
│    ├─ [+ New Ticket] ──────► Create ticket modal (center)   │
│    └─ search / filter ─────► same board, filtered data      │
└─────────────────────────────────────────────────────────────┘
```

| From | Action | To |
|------|--------|-----|
| Board | Click ticket card | Detail drawer opens; card highlighted |
| Board | Click `+ New Ticket` | Create modal opens |
| Board | Change search or status filter | Board refreshes in place |
| Detail drawer | Click `×` or backdrop | Drawer closes; board selection cleared |
| Detail drawer | Successful field save | Drawer stays open; card on board updates |
| Detail drawer | Successful status change | Drawer + board column update |
| Create modal | Submit success | Modal closes; new card in **Open** column |
| Create modal | Cancel / `×` | Modal closes; no change |

No separate routes for detail or create in Core — optional hash/query (`?ticket=:id`) for deep-linking is Stretch; drawer open state is local React state.

---

## Global shell

Persistent header on the board page:

- **User picker** — dropdown of seeded users (`GET /api/users`). Required before create ticket or add comment. If unset, those actions are disabled with helper text: *"Select a user to create tickets and comments."*
- **+ New Ticket** — opens create modal.
- **Network error banner** — full-width strip below header when initial load or refetch fails (see [Error states](#error-states)).

---

## Screen 1 — Board view (kanban)

**Purpose:** Primary workspace. Five columns by status; filter and search across the whole board.

### Layout (words)

- **Top toolbar:** keyword search input (left), status filter dropdown (center-right), optional ticket count summary.
- **Search:** debounced (~300ms); calls `GET /api/tickets?q=...&status=...`. Matches title and description.
- **Status filter:** multi-select dropdown (checkboxes inside) — e.g. "All statuses", or any combination of the five values. AND-combined with search. Clearing filter shows all statuses (still subject to `q`).
- **Board:** horizontal scroll if needed; five columns fixed order: `Open` → `In Progress` → `Resolved` → `Closed` → `Cancelled`.
- **Column header:** status name + count badge.
- **Cards:** compact — short id (last 6 chars or full), title (truncated), priority pill (`Low`/`Medium`/`High`), assignee initials avatar or "—" unassigned.
- **Click card:** opens detail drawer; selected card gets a visible border/background.
- **Empty column:** muted "No tickets" placeholder inside column (not an error).
- **No results (search/filter):** all columns empty + dedicated empty state message in board center (see [Empty states](#empty-states)).

### Wireframe

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ Support Tickets          Acting as: [ Priya Sharma        ▼]    [+ New Ticket] │
├──────────────────────────────────────────────────────────────────────────────┤
│ 🔍 [ vpn connection issue          ]    Status: [ All statuses        ▼ ]   │
├──────────┬──────────────┬───────────┬─────────┬─────────────────────────────┤
│ Open (2) │ In Prog. (1) │ Resolved  │ Closed  │ Cancelled                   │
│          │              │    (1)    │  (0)    │    (0)                      │
├──────────┼──────────────┼───────────┼─────────┼─────────────────────────────┤
│ ┌──────┐ │ ┌──────┐       │ ┌──────┐  │         │                             │
│ │#45b  │ │ │#45b ◄┼─sel. │ │#45e  │  │  No     │         No                  │
│ │VPN   │ │ │Printer│       │ │Email │  │ tickets │       tickets             │
│ │[High]│ │ │[Low] │       │ │[Med] │  │         │                             │
│ │ JL   │ │ │  —   │       │ │ PS   │  │         │                             │
│ └──────┘ │ └──────┘       │ └──────┘  │         │                             │
│ ┌──────┐ │              │           │         │                             │
│ │#45c  │ │              │           │         │                             │
│ │Billing│              │           │         │                             │
│ └──────┘ │              │           │         │                             │
└──────────┴──────────────┴───────────┴─────────┴─────────────────────────────┘
                                                      ┌─────────────────────────┐
                                                      │ Detail drawer (overlay) │
                                                      │ (see Screen 2)          │
                                                      └─────────────────────────┘
```

**Data:** `GET /api/tickets` with `q` and `status` query params. Client groups returned tickets into columns by `status` — no per-column API calls.

---

## Screen 2 — Ticket detail (drawer)

**Purpose:** View and edit ticket fields, transition status, read and add comments. Slides in from the right (~40% width on desktop; full width on narrow screens).

### Layout (words)

**Header**
- Short id + title (read-only in header line).
- Close `×` button.

**Metadata strip (read-only)**
- Status badge (current value).
- Created by name, `createdAt`, `updatedAt`.

**Editable fields**
- Title — text input.
- Description — textarea.
- Priority — select: `Low` | `Medium` | `High`.
- Assignee — dropdown from seeded users + "Unassigned" (`assignedTo: null`).
- **Save** button (or auto-save on blur — either is fine; document choice in implementation). Only sends `PATCH /api/tickets/:id` with changed fields. Does **not** include `status`.

**Status change (separate from field save)**
- Label: "Move to"
- Control: dropdown or button group populated **only** from `ticket.validNextStates` returned by `GET /api/tickets/:id` (or last successful response).
- If `validNextStates` is `[]` (terminal ticket), control is hidden or disabled with note: *"No further status changes."*
- On select → immediate `PATCH /api/tickets/:id/status` (or explicit "Apply" — prefer immediate for fewer clicks).
- **No hardcoded transition map in frontend.** After status error, refetch detail to refresh `validNextStates`.

**Comments**
- Thread below a divider, oldest first.
- Each row: author name, relative or absolute timestamp, message body.
- Add-comment box at bottom: textarea + **Post** button.
- Requires user picker set globally; if not, show inline hint and disable Post.
- Success: clear textarea, append comment to thread, no page reload.

**Field validation errors:** inline under the field (red text from API `details`).

**Transition errors:** inline alert below status control (amber/red) with server `message`; not the same style as network banner.

### Wireframe

```
                                    ┌────────────────────────────────────┐
                                    │ #45b  VPN drops on macOS        [×]│
                                    ├────────────────────────────────────┤
                                    │ Status: [In Progress]              │
                                    │ Created by Priya · 22 Jul 09:14    │
                                    │ Updated 22 Jul 11:02               │
                                    ├────────────────────────────────────┤
                                    │ Title                              │
                                    │ [ VPN drops every 20 minutes     ] │
                                    │ Description                        │
                                    │ [ User reports disconnects...    ] │
                                    │ [                                ] │
                                    │ Priority [ High ▼]  Assignee [JL▼] │
                                    │                      [ Save ]      │
                                    ├────────────────────────────────────┤
                                    │ Move to [ Resolved          ▼ ]    │
                                    │ ⚠ Invalid transition: Open → Closed│  ← only on error
                                    ├────────────────────────────────────┤
                                    │ Comments                           │
                                    │ ┌────────────────────────────────┐ │
                                    │ │ Jordan Lee · 22 Jul 10:00      │ │
                                    │ │ Reproduced on internal MacBook │ │
                                    │ ├────────────────────────────────┤ │
                                    │ │ Jordan Lee · 22 Jul 10:45     │ │
                                    │ │ Asked user to disable split... │ │
                                    │ └────────────────────────────────┘ │
                                    │ [ Add a comment...             ] │
                                    │                      [ Post ]    │
                                    └────────────────────────────────────┘
```

**validNextStates driving the control (examples):**

| Current status | Dropdown options |
|----------------|------------------|
| `Open` | `In Progress`, `Cancelled` |
| `In Progress` | `Resolved`, `Cancelled` |
| `Resolved` | `Closed` |
| `Closed` | *(control hidden/disabled)* |
| `Cancelled` | *(control hidden/disabled)* |

---

## Screen 3 — Create ticket (modal)

**Purpose:** Create a new ticket in `Open` status. Centered modal with backdrop; traps focus while open.

### Layout (words)

- **Fields:** title, description, priority (required), assignee (optional dropdown + "Unassigned").
- **Acting user:** taken from global user picker — not re-selected in modal. If picker unset, primary button disabled and message shown.
- **Submit:** `POST /api/tickets` with `createdBy` from picker.
- **Cancel:** closes without save.
- **Validation:** inline on blur or on submit — map API `VALIDATION_ERROR` field errors to inputs. Client-side guard for empty required fields before network call.
- **Success:** close modal, refetch board (or optimistically insert card in Open column).

### Wireframe

```
              ┌─────────────────────────────────────────┐
              │  Create ticket                       [×]│
              ├─────────────────────────────────────────┤
              │  Title *                                │
              │  [ Cannot access shared drive         ]   │
              │  Description *                          │
              │  [ Permission denied on finance share ]   │
              │  [                                     ]   │
              │  Priority * [ Medium ▼]                   │
              │  Assignee   [ Unassigned            ▼]   │
              │                                         │
              │  ⚠ Title is required                    │  ← inline error
              │                                         │
              │              [ Cancel ]  [ Create ]     │
              └─────────────────────────────────────────┘
                        (dimmed backdrop)
```

---

## Empty states

### No tickets at all (fresh seed / empty DB)

Board shows five columns with column-level *"No tickets"* placeholders. Optional centered message: *"No tickets yet. Create one to get started."* with emphasis on `+ New Ticket`.

```
┌────────────────────────────────────────────────────┐
│           No tickets yet                           │
│   Create your first ticket to populate the board.  │
│              [ + New Ticket ]                      │
└────────────────────────────────────────────────────┘
```

### Search/filter — no matches

Board columns all empty; centered message:

```
┌────────────────────────────────────────────────────┐
│           No tickets match your filters            │
│   Try clearing the search box or status filter.    │
│              [ Clear filters ]                     │
└────────────────────────────────────────────────────┘
```

`Clear filters` resets `q` and status dropdown to "All statuses", then refetches.

### Empty comment thread

In detail drawer: *"No comments yet. Be the first to reply."* above the add-comment box.

### Terminal status — no transitions

Status section shows read-only badge only: *"This ticket is Closed and cannot be moved."* (or Cancelled).

---

## Error states

### Network / server unreachable

Full-width **banner** below header (distinct color, e.g. red/neutral — not the same as inline field errors):

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ ⚠  Could not reach the server. Check that the API is running and try again.  │
│                                                      [ Retry ]               │
└──────────────────────────────────────────────────────────────────────────────┘
```

- Shown when `GET /api/tickets` or initial `GET /api/users` fails (network error, connection refused).
- Board area shows skeleton or last-known data with stale indicator — prefer empty with banner if no cached data.
- **Retry** re-runs failed fetch.

### API error on mutation (non-transition)

Inline under the relevant form (create modal or detail save): display `error.message` and per-field `details` for `VALIDATION_ERROR`.

### Invalid status transition

**Not** the global network banner. Inline alert in the detail drawer directly under the status control:

```
┌─────────────────────────────────────────────────────────┐
│ ⛔ Invalid status transition: Closed → In Progress      │
│    Allowed next: (none)                                 │
└─────────────────────────────────────────────────────────┘
```

- Populated from `INVALID_TRANSITION` response: `message` + `details.validNextStates`.
- Optionally a brief toast (auto-dismiss 5s) **in addition** to inline — inline is required so the message is not missed.
- After error: refetch `GET /api/tickets/:id` to sync `status` and `validNextStates` (handles concurrent updates).

### 404 — ticket deleted or stale id

If detail fetch returns 404: close drawer, toast *"Ticket no longer exists."*, refetch board list.

---

## Interaction flows (sequence)

### Create ticket

```
User picker set → [+ New Ticket] → fill form → [Create]
  → POST /api/tickets → 201 → close modal → refetch list → card in Open column
  → validation error → inline messages, modal stays open
```

### Edit fields

```
Open drawer → change title/priority → [Save]
  → PATCH /api/tickets/:id → 200 → update card in column (title/priority/assignee)
  → status unchanged
```

### Change status

```
Open drawer → validNextStates = ["Resolved","Cancelled"] → select Resolved
  → PATCH /api/tickets/:id/status → 200 → card moves to Resolved column
  → 400 INVALID_TRANSITION → inline alert, card stays put, refetch detail
```

### Add comment

```
User picker set → type message → [Post]
  → POST /api/tickets/:id/comments → 201 → append to thread, clear input
  → works on Closed/Cancelled tickets
```

### Search and filter

```
Type in search → debounce → GET /api/tickets?q=...&status=...
Change status dropdown → immediate refetch with selected statuses
Both active → AND logic
No results → empty state with Clear filters
```

---

## Responsive notes

| Viewport | Behavior |
|----------|----------|
| Desktop (≥1024px) | Five columns visible; detail drawer 400–480px right |
| Tablet | Horizontal scroll on board; drawer ~50% width |
| Mobile | Single column or horizontal scroll; drawer full-screen sheet |

Core assessment does not require mobile polish, but layout should not break.

---

## Frontend ↔ API contract

| UI control | API | Notes |
|------------|-----|-------|
| Board load | `GET /api/tickets` | Group by `status` client-side |
| Search box | `q` query param | Debounced |
| Status filter | `status` query param(s) | Multi-select dropdown |
| User picker | `GET /api/users` | Once on mount |
| Create form | `POST /api/tickets` | `createdBy` from picker |
| Detail open | `GET /api/tickets/:id` | Includes `comments`, `validNextStates` |
| Field save | `PATCH /api/tickets/:id` | No `status` in body |
| Status change | `PATCH /api/tickets/:id/status` | Options from `validNextStates` only |
| Add comment | `POST /api/tickets/:id/comments` | `createdBy` from picker |

**Rule:** If tempted to add `const TRANSITIONS = { Open: [...] }` in frontend — delete it and use `validNextStates` from the API instead.
