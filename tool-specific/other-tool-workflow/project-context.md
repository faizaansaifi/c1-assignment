# Project Context — Support Ticket Management System

> **Source of truth.** Paste this at the top of future sessions. If a later request contradicts anything here, call it out explicitly — do not silently pick one interpretation.

---

## Business context

This is a small **internal** Support Ticket Management System used by staff inside an organization. Internal users can create tickets, update ticket details, add comments, search and filter the ticket list, and move tickets through a **defined lifecycle** from creation to closure. There is no public-facing portal and no customer self-service — every actor is an internal user whose identity comes from seeded data, not from a registration or admin UI.

---

## Entities and fields

These are the only domain entities. Field names are canonical — use them in Mongoose schemas, API payloads, and the frontend.

### User *(seeded only — no user-management UI)*

| Field  | Type   | Notes                                      |
|--------|--------|--------------------------------------------|
| `id`   | string | Unique identifier                          |
| `name` | string | Display name                               |
| `email`| string |                                            |
| `role` | string |                                            |

Users exist in the database via seed scripts. The app may reference users for `createdBy`, `assignedTo`, and comment authorship, but there is **no** UI or API for creating, editing, or deleting users.

### Ticket

| Field         | Type     | Notes                                      |
|---------------|----------|--------------------------------------------|
| `id`          | string   | Unique identifier                          |
| `title`       | string   |                                            |
| `description` | string   |                                            |
| `priority`    | string   |                                            |
| `status`      | string   | Must follow the state machine below          |
| `assignedTo`  | string   | User `id`                                  |
| `createdBy`   | string   | User `id`                                  |
| `createdAt`   | datetime | Set on create                              |
| `updatedAt`   | datetime | Set on every update                          |

### Comment

| Field       | Type     | Notes                                      |
|-------------|----------|--------------------------------------------|
| `id`        | string   | Unique identifier                          |
| `ticketId`  | string   | FK to Ticket `id`                          |
| `message`   | string   | Comment body                               |
| `createdBy` | string   | User `id`                                  |
| `createdAt` | datetime | Set on create                              |

---

## Ticket status state machine

**This is the hardest and most important piece of the whole exercise.** All status changes must be validated on the **backend** — the frontend may mirror allowed transitions for UX, but the API is authoritative.

### Allowed transitions

| From          | To            |
|---------------|---------------|
| `Open`        | `In Progress` |
| `In Progress` | `Resolved`    |
| `Resolved`    | `Closed`      |
| `Open`        | `Cancelled`   |
| `In Progress` | `Cancelled`   |

### Terminal states

- **`Closed`** — no further transitions.
- **`Cancelled`** — no further transitions.

### Rejection rule

**Any transition not listed above must be rejected by the backend** with a clear, explicit error (e.g. HTTP 400 with a message naming the invalid `from` → `to` pair). Examples of transitions that **must** be rejected:

- `Open` → `Resolved`, `Open` → `Closed`
- `In Progress` → `Open`, `In Progress` → `Closed`
- `Resolved` → `Open`, `Resolved` → `In Progress`, `Resolved` → `Cancelled`
- `Closed` → anything
- `Cancelled` → anything
- Same-status “transitions” (no-op) — reject unless explicitly allowed elsewhere in the API contract

Do not infer extra paths, skip states, or allow admins to override the machine unless a future spec amendment is recorded here first.

---

## Tech stack

| Layer              | Choice                          |
|--------------------|---------------------------------|
| Frontend           | React + Vite                    |
| Backend            | Node.js + Express               |
| Persistence        | MongoDB + Mongoose              |
| Backend tests      | Jest + Supertest (integration)  |

### Repository layout (reference)

- `src/frontend/` — React (Vite) app
- `src/backend/` — Express API
- `database/` — seed data, schema notes
- `tests/` — backend integration tests (Jest + Supertest)

---

## Non-negotiables

1. **Backend-enforced validation** — request shape, required fields, enum values (priority, status), referential integrity (user ids, ticket ids), and especially the **status state machine** must be validated in Express/Mongoose middleware or service layer. Never rely on the frontend alone.

2. **No secrets committed** — use `.env` locally; commit only `.env.example` with placeholder values. No API keys, connection strings with credentials, or tokens in code, tests, or docs.

3. **Real persistence** — data must survive a server restart. Use a real MongoDB instance (local or container), not an in-memory store or mock database for the running application. Seed data reloads from `database/seed-data/` scripts, not from ephemeral process memory.

---

## Conflict resolution

When a new instruction conflicts with this document, **stop and flag the conflict** to the user. Do not implement the conflicting behavior without explicit approval and an update to this file.
