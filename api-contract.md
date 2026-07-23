# API Contract

REST API for the Support Ticket Management System (Core scope).

**Base URL:** `http://localhost:3001/api`  
**Content-Type:** `application/json`  
**Auth:** None — `createdBy` is supplied by the client (user picker).

**Canonical field names:** `createdBy`, `assignedTo` (user id strings).  
**Status strings:** exact labels from project-context, including `In Progress` (with a space).

---

## Shared types

### UserSummary

```json
{
  "id": "66a1b2c3d4e5f6789012345a",
  "name": "Priya Sharma",
  "email": "priya.sharma@company.internal",
  "role": "Agent"
}
```

### Ticket (list item)

```json
{
  "id": "66a1b2c3d4e5f6789012345b",
  "title": "VPN drops every 20 minutes on macOS",
  "description": "User reports VPN disconnects after ~20 min idle.",
  "priority": "High",
  "status": "In Progress",
  "assignedTo": "66a1b2c3d4e5f6789012345c",
  "assignedToUser": { "id": "...", "name": "Jordan Lee", "email": "...", "role": "Agent" },
  "createdBy": "66a1b2c3d4e5f6789012345a",
  "createdByUser": { "id": "...", "name": "Priya Sharma", "email": "...", "role": "Agent" },
  "createdAt": "2026-07-22T09:14:00.000Z",
  "updatedAt": "2026-07-22T11:02:33.000Z"
}
```

`assignedToUser` is `null` when unassigned. Populated user objects are optional on list responses but **included on detail**.

### Comment

```json
{
  "id": "66a1b2c3d4e5f6789012345d",
  "ticketId": "66a1b2c3d4e5f6789012345b",
  "message": "Asked user to try split tunneling off.",
  "createdBy": "66a1b2c3d4e5f6789012345c",
  "createdByUser": { "id": "...", "name": "Jordan Lee", "email": "...", "role": "Agent" },
  "createdAt": "2026-07-22T10:45:12.000Z"
}
```

### Error envelope (all non-2xx)

```json
{
  "error": {
    "code": "STRING_CODE",
    "message": "Human-readable message",
    "details": {}
  }
}
```

`details` is omitted when not applicable.

| Code | HTTP | When |
|------|------|------|
| `VALIDATION_ERROR` | 400 | Invalid body, query, or unknown/forbidden fields |
| `INVALID_USER` | 400 | `createdBy` or `assignedTo` references a non-existent user |
| `INVALID_TRANSITION` | 400 | Illegal ticket status transition |
| `NOT_FOUND` | 404 | Ticket (or route id) not found |
| `INTERNAL_ERROR` | 500 | Unhandled server error |

---

## Endpoint: List users

**Method:** `GET`  
**Path:** `/api/users`  
**Purpose:** Return all seeded users for the user picker and assignee dropdown. Read-only; no pagination in Core.

### Request

No body. No query parameters.

### Response

**200 OK**

```json
{
  "users": [
    {
      "id": "66a1b2c3d4e5f6789012345a",
      "name": "Priya Sharma",
      "email": "priya.sharma@company.internal",
      "role": "Agent"
    },
    {
      "id": "66a1b2c3d4e5f6789012345c",
      "name": "Jordan Lee",
      "email": "jordan.lee@company.internal",
      "role": "Lead"
    }
  ]
}
```

Ordered by `name` ascending.

### Validation Rules

None.

### Error Responses

| HTTP | Code | When |
|------|------|------|
| 500 | `INTERNAL_ERROR` | Database or unexpected failure |

---

## Endpoint: List tickets

**Method:** `GET`  
**Path:** `/api/tickets`  
**Purpose:** Return tickets for the kanban board, with optional keyword search and status filter.

### Request

**Query parameters:**

| Param | Type | Required | Description |
|-------|------|----------|-------------|
| `q` | string | no | Case-insensitive keyword search against `title` and `description`. Omit or empty → no text filter. |
| `status` | string | no | Filter by status. Repeat param or comma-separated for multiple values, e.g. `?status=Open&status=In Progress` or `?status=Open,In Progress`. Omit → all statuses. |

**Examples:**

```
GET /api/tickets
GET /api/tickets?q=vpn
GET /api/tickets?status=Open&status=In Progress
GET /api/tickets?q=billing&status=Resolved&status=Closed
```

When both `q` and `status` are present, results must match **both** (AND logic).

### Response

**200 OK**

```json
{
  "tickets": [
    {
      "id": "66a1b2c3d4e5f6789012345b",
      "title": "VPN drops every 20 minutes on macOS",
      "description": "User reports VPN disconnects after ~20 min idle.",
      "priority": "High",
      "status": "In Progress",
      "assignedTo": "66a1b2c3d4e5f6789012345c",
      "assignedToUser": {
        "id": "66a1b2c3d4e5f6789012345c",
        "name": "Jordan Lee",
        "email": "jordan.lee@company.internal",
        "role": "Lead"
      },
      "createdBy": "66a1b2c3d4e5f6789012345a",
      "createdByUser": {
        "id": "66a1b2c3d4e5f6789012345a",
        "name": "Priya Sharma",
        "email": "priya.sharma@company.internal",
        "role": "Agent"
      },
      "createdAt": "2026-07-22T09:14:00.000Z",
      "updatedAt": "2026-07-22T11:02:33.000Z"
    }
  ]
}
```

Empty array when no tickets match (not an error).

Default sort: `createdAt` descending (newest first).

### Validation Rules

- Each `status` value must be one of: `Open`, `In Progress`, `Resolved`, `Closed`, `Cancelled`.
- `q` consisting of only whitespace is treated as empty (no text filter).

### Error Responses

| HTTP | Code | When | Example `details` |
|------|------|------|-------------------|
| 400 | `VALIDATION_ERROR` | Invalid `status` enum value in query | `{ "status": ["Invalid status value: Foo"] }` |
| 500 | `INTERNAL_ERROR` | Database or unexpected failure | — |

---

## Endpoint: Create ticket

**Method:** `POST`  
**Path:** `/api/tickets`  
**Purpose:** Create a new ticket. Server always sets `status` to `Open`.

### Request

```json
{
  "title": "Cannot access shared drive",
  "description": "User gets permission denied on \\\\fileserver\\finance since this morning.",
  "priority": "Medium",
  "createdBy": "66a1b2c3d4e5f6789012345a",
  "assignedTo": "66a1b2c3d4e5f6789012345c"
}
```

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `title` | string | **yes** | Non-empty after trim; max 200 chars |
| `description` | string | **yes** | Non-empty after trim; max 5000 chars |
| `priority` | string | **yes** | `Low` \| `Medium` \| `High` |
| `createdBy` | string | **yes** | User `id` |
| `assignedTo` | string \| null | no | User `id`; omit or `null` = unassigned |

**Forbidden:** `status` must not appear in the body (use status endpoint after create).

### Response

**201 Created**

```json
{
  "ticket": {
    "id": "66a1b2c3d4e5f6789012345e",
    "title": "Cannot access shared drive",
    "description": "User gets permission denied on \\\\fileserver\\finance since this morning.",
    "priority": "Medium",
    "status": "Open",
    "assignedTo": "66a1b2c3d4e5f6789012345c",
    "assignedToUser": {
      "id": "66a1b2c3d4e5f6789012345c",
      "name": "Jordan Lee",
      "email": "jordan.lee@company.internal",
      "role": "Lead"
    },
    "createdBy": "66a1b2c3d4e5f6789012345a",
    "createdByUser": {
      "id": "66a1b2c3d4e5f6789012345a",
      "name": "Priya Sharma",
      "email": "priya.sharma@company.internal",
      "role": "Agent"
    },
    "validNextStates": ["In Progress", "Cancelled"],
    "createdAt": "2026-07-22T14:30:00.000Z",
    "updatedAt": "2026-07-22T14:30:00.000Z"
  }
}
```

`validNextStates` is derived from the state machine for the ticket's current status (`Open` → `["In Progress", "Cancelled"]`).

### Validation Rules

- `title` and `description` required; whitespace-only → 400.
- `priority` must be `Low`, `Medium`, or `High`.
- `createdBy` must reference an existing user.
- `assignedTo`, if provided and non-null, must reference an existing user.
- `status` in body → **400** `VALIDATION_ERROR` (forbidden field).
- Unknown extra keys → **400** `VALIDATION_ERROR` (strict schema).

### Error Responses

| HTTP | Code | When | Example body |
|------|------|------|--------------|
| 400 | `VALIDATION_ERROR` | Empty `title` | `{ "error": { "code": "VALIDATION_ERROR", "message": "Validation failed", "details": { "title": ["Title is required"] } } }` |
| 400 | `VALIDATION_ERROR` | Invalid `priority` | `{ "error": { "code": "VALIDATION_ERROR", "message": "Validation failed", "details": { "priority": ["Priority must be Low, Medium, or High"] } } }` |
| 400 | `INVALID_USER` | Unknown `createdBy` | `{ "error": { "code": "INVALID_USER", "message": "User not found for createdBy" } }` |
| 400 | `INVALID_USER` | Unknown `assignedTo` | `{ "error": { "code": "INVALID_USER", "message": "User not found for assignedTo" } }` |
| 500 | `INTERNAL_ERROR` | Unexpected failure | — |

---

## Endpoint: Get ticket detail

**Method:** `GET`  
**Path:** `/api/tickets/:id`  
**Purpose:** Return a single ticket with populated user fields, `validNextStates`, and its comments (oldest first).

### Request

**Path parameters:**

| Param | Type | Description |
|-------|------|-------------|
| `id` | string | Ticket `id` (MongoDB ObjectId string) |

No body.

### Response

**200 OK**

```json
{
  "ticket": {
    "id": "66a1b2c3d4e5f6789012345b",
    "title": "VPN drops every 20 minutes on macOS",
    "description": "User reports VPN disconnects after ~20 min idle. Reproduced on Sonoma 14.5.",
    "priority": "High",
    "status": "In Progress",
    "assignedTo": "66a1b2c3d4e5f6789012345c",
    "assignedToUser": {
      "id": "66a1b2c3d4e5f6789012345c",
      "name": "Jordan Lee",
      "email": "jordan.lee@company.internal",
      "role": "Lead"
    },
    "createdBy": "66a1b2c3d4e5f6789012345a",
    "createdByUser": {
      "id": "66a1b2c3d4e5f6789012345a",
      "name": "Priya Sharma",
      "email": "priya.sharma@company.internal",
      "role": "Agent"
    },
    "validNextStates": ["Resolved", "Cancelled"],
    "createdAt": "2026-07-22T09:14:00.000Z",
    "updatedAt": "2026-07-22T11:02:33.000Z",
    "comments": [
      {
        "id": "66a1b2c3d4e5f6789012345d",
        "ticketId": "66a1b2c3d4e5f6789012345b",
        "message": "Reproduced on internal MacBook — investigating client timeout.",
        "createdBy": "66a1b2c3d4e5f6789012345c",
        "createdByUser": {
          "id": "66a1b2c3d4e5f6789012345c",
          "name": "Jordan Lee",
          "email": "jordan.lee@company.internal",
          "role": "Lead"
        },
        "createdAt": "2026-07-22T10:00:00.000Z"
      },
      {
        "id": "66a1b2c3d4e5f6789012345f",
        "ticketId": "66a1b2c3d4e5f6789012345b",
        "message": "Asked user to disable split tunneling for a trial period.",
        "createdBy": "66a1b2c3d4e5f6789012345c",
        "createdByUser": {
          "id": "66a1b2c3d4e5f6789012345c",
          "name": "Jordan Lee",
          "email": "jordan.lee@company.internal",
          "role": "Lead"
        },
        "createdAt": "2026-07-22T10:45:12.000Z"
      }
    ]
  }
}
```

`validNextStates` examples by current status:

| `status` | `validNextStates` |
|----------|-------------------|
| `Open` | `["In Progress", "Cancelled"]` |
| `In Progress` | `["Resolved", "Cancelled"]` |
| `Resolved` | `["Closed"]` |
| `Closed` | `[]` |
| `Cancelled` | `[]` |

### Validation Rules

- `id` must be a valid ObjectId format; ticket must exist.

### Error Responses

| HTTP | Code | When | Example body |
|------|------|------|--------------|
| 404 | `NOT_FOUND` | Ticket does not exist | `{ "error": { "code": "NOT_FOUND", "message": "Ticket not found" } }` |
| 500 | `INTERNAL_ERROR` | Unexpected failure | — |

---

## Endpoint: Update ticket fields

**Method:** `PATCH`  
**Path:** `/api/tickets/:id`  
**Purpose:** Update `title`, `description`, `priority`, and/or `assignedTo`. **Does not change `status`** — use the status endpoint.

### Request

**Path parameters:** `id` — ticket id.

**Body** (at least one field required):

```json
{
  "title": "VPN disconnects on macOS (updated)",
  "description": "Updated repro steps after user installed patch 3.2.1.",
  "priority": "High",
  "assignedTo": null
}
```

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `title` | string | no* | Non-empty after trim if provided |
| `description` | string | no* | Non-empty after trim if provided |
| `priority` | string | no | `Low` \| `Medium` \| `High` |
| `assignedTo` | string \| null | no | User `id`; `null` clears assignee |

\* At least one of the four fields must be present.

**Forbidden:** `status` must not appear in the body.

### Response

**200 OK**

```json
{
  "ticket": {
    "id": "66a1b2c3d4e5f6789012345b",
    "title": "VPN disconnects on macOS (updated)",
    "description": "Updated repro steps after user installed patch 3.2.1.",
    "priority": "High",
    "status": "In Progress",
    "assignedTo": null,
    "assignedToUser": null,
    "createdBy": "66a1b2c3d4e5f6789012345a",
    "createdByUser": {
      "id": "66a1b2c3d4e5f6789012345a",
      "name": "Priya Sharma",
      "email": "priya.sharma@company.internal",
      "role": "Agent"
    },
    "validNextStates": ["Resolved", "Cancelled"],
    "createdAt": "2026-07-22T09:14:00.000Z",
    "updatedAt": "2026-07-22T15:10:00.000Z"
  }
}
```

`status` is unchanged from before the PATCH. Field updates are allowed when ticket is `Closed` or `Cancelled`.

### Validation Rules

- At least one updatable field required.
- `title` / `description` cannot be empty or whitespace-only if provided.
- `priority` must be valid enum if provided.
- `assignedTo`, if non-null, must reference an existing user.
- `status` in body → **400** `VALIDATION_ERROR` (forbidden — use `PATCH /api/tickets/:id/status`).
- Unknown extra keys → **400**.

### Error Responses

| HTTP | Code | When | Example body |
|------|------|------|--------------|
| 400 | `VALIDATION_ERROR` | Empty `title` | `{ "error": { "code": "VALIDATION_ERROR", "message": "Validation failed", "details": { "title": ["Title cannot be empty"] } } }` |
| 400 | `VALIDATION_ERROR` | `status` field present | `{ "error": { "code": "VALIDATION_ERROR", "message": "Status cannot be updated on this endpoint. Use PATCH /api/tickets/:id/status." } }` |
| 400 | `INVALID_USER` | Unknown `assignedTo` | `{ "error": { "code": "INVALID_USER", "message": "User not found for assignedTo" } }` |
| 404 | `NOT_FOUND` | Ticket not found | `{ "error": { "code": "NOT_FOUND", "message": "Ticket not found" } }` |
| 500 | `INTERNAL_ERROR` | Unexpected failure | — |

---

## Endpoint: Transition ticket status

**Method:** `PATCH`  
**Path:** `/api/tickets/:id/status`  
**Purpose:** Change ticket `status` only. **State machine is enforced here** — not on generic PATCH. This is the authoritative transition path.

### Allowed transitions

| From | To |
|------|-----|
| `Open` | `In Progress` |
| `In Progress` | `Resolved` |
| `Resolved` | `Closed` |
| `Open` | `Cancelled` |
| `In Progress` | `Cancelled` |

All other transitions are rejected with **400** `INVALID_TRANSITION`. Database status is unchanged on rejection.

### Request

**Path parameters:** `id` — ticket id.

```json
{
  "status": "Resolved"
}
```

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `status` | string | **yes** | Target status; must be one of the five known values |

### Response

**200 OK** (legal transition)

```json
{
  "ticket": {
    "id": "66a1b2c3d4e5f6789012345b",
    "title": "VPN drops every 20 minutes on macOS",
    "description": "User reports VPN disconnects after ~20 min idle.",
    "priority": "High",
    "status": "Resolved",
    "assignedTo": "66a1b2c3d4e5f6789012345c",
    "assignedToUser": {
      "id": "66a1b2c3d4e5f6789012345c",
      "name": "Jordan Lee",
      "email": "jordan.lee@company.internal",
      "role": "Lead"
    },
    "createdBy": "66a1b2c3d4e5f6789012345a",
    "createdByUser": {
      "id": "66a1b2c3d4e5f6789012345a",
      "name": "Priya Sharma",
      "email": "priya.sharma@company.internal",
      "role": "Agent"
    },
    "validNextStates": ["Closed"],
    "createdAt": "2026-07-22T09:14:00.000Z",
    "updatedAt": "2026-07-22T16:00:00.000Z"
  }
}
```

### Validation Rules

1. `status` required; must be one of: `Open`, `In Progress`, `Resolved`, `Closed`, `Cancelled`.
2. Ticket must exist.
3. Load **current** status from database at write time.
4. Call `isValidTransition(currentStatus, requestedStatus)` from the pure state machine module.
5. If invalid → **400** `INVALID_TRANSITION`; do not persist.
6. If valid → persist new status, update `updatedAt`, return ticket with new `validNextStates`.
7. Same-status request (e.g. `In Progress` → `In Progress`) → **400** `INVALID_TRANSITION`.

### Error Responses

#### Invalid transition — **400** `INVALID_TRANSITION`

**Example: `Closed` → `In Progress`** (terminal state; re-open not allowed)

Request (ticket currently `Closed`):

```json
{ "status": "In Progress" }
```

Response:

```json
{
  "error": {
    "code": "INVALID_TRANSITION",
    "message": "Invalid status transition: Closed → In Progress",
    "details": {
      "currentStatus": "Closed",
      "requestedStatus": "In Progress",
      "validNextStates": []
    }
  }
}
```

**Example: `Open` → `Closed`** (skipped states)

```json
{
  "error": {
    "code": "INVALID_TRANSITION",
    "message": "Invalid status transition: Open → Closed",
    "details": {
      "currentStatus": "Open",
      "requestedStatus": "Closed",
      "validNextStates": ["In Progress", "Cancelled"]
    }
  }
}
```

**Example: `In Progress` → `In Progress`** (same-state no-op)

```json
{
  "error": {
    "code": "INVALID_TRANSITION",
    "message": "Invalid status transition: In Progress → In Progress",
    "details": {
      "currentStatus": "In Progress",
      "requestedStatus": "In Progress",
      "validNextStates": ["Resolved", "Cancelled"]
    }
  }
}
```

**Example: `Cancelled` → `Open`**

```json
{
  "error": {
    "code": "INVALID_TRANSITION",
    "message": "Invalid status transition: Cancelled → Open",
    "details": {
      "currentStatus": "Cancelled",
      "requestedStatus": "Open",
      "validNextStates": []
    }
  }
}
```

#### Other errors

| HTTP | Code | When | Example body |
|------|------|------|--------------|
| 400 | `VALIDATION_ERROR` | Missing `status` or unknown status string | `{ "error": { "code": "VALIDATION_ERROR", "message": "Validation failed", "details": { "status": ["Status is required"] } } }` |
| 404 | `NOT_FOUND` | Ticket id not found | `{ "error": { "code": "NOT_FOUND", "message": "Ticket not found" } }` |
| 500 | `INTERNAL_ERROR` | Unexpected failure | — |

> On any `INVALID_TRANSITION`, the ticket's `status` in MongoDB **must remain** `currentStatus`.

---

## Endpoint: Add comment

**Method:** `POST`  
**Path:** `/api/tickets/:id/comments`  
**Purpose:** Add a create-only comment to an existing ticket. Allowed in **any** ticket status, including `Closed` and `Cancelled`.

### Request

**Path parameters:** `id` — ticket id.

```json
{
  "message": "Closing loop — user confirmed VPN stable after client downgrade.",
  "createdBy": "66a1b2c3d4e5f6789012345a"
}
```

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `message` | string | **yes** | Non-empty after trim; max 2000 chars |
| `createdBy` | string | **yes** | User `id` |

### Response

**201 Created**

```json
{
  "comment": {
    "id": "66a1b2c3d4e5f6789012345g",
    "ticketId": "66a1b2c3d4e5f6789012345b",
    "message": "Closing loop — user confirmed VPN stable after client downgrade.",
    "createdBy": "66a1b2c3d4e5f6789012345a",
    "createdByUser": {
      "id": "66a1b2c3d4e5f6789012345a",
      "name": "Priya Sharma",
      "email": "priya.sharma@company.internal",
      "role": "Agent"
    },
    "createdAt": "2026-07-22T17:22:00.000Z"
  }
}
```

### Validation Rules

- `message` required; whitespace-only → 400.
- `createdBy` must reference an existing user.
- Ticket `id` must exist (any status).
- Unknown extra keys → 400.

### Error Responses

| HTTP | Code | When | Example body |
|------|------|------|--------------|
| 400 | `VALIDATION_ERROR` | Empty `message` | `{ "error": { "code": "VALIDATION_ERROR", "message": "Validation failed", "details": { "message": ["Message is required"] } } }` |
| 400 | `INVALID_USER` | Unknown `createdBy` | `{ "error": { "code": "INVALID_USER", "message": "User not found for createdBy" } }` |
| 404 | `NOT_FOUND` | Ticket not found | `{ "error": { "code": "NOT_FOUND", "message": "Ticket not found" } }` |
| 500 | `INTERNAL_ERROR` | Unexpected failure | — |

---

## State machine reference

```
Open        → In Progress, Cancelled
In Progress → Resolved, Cancelled
Resolved    → Closed
Closed      → (terminal)
Cancelled   → (terminal)
```

**Implementation rule:** Transition logic lives only in `src/backend/state-machine/` and is invoked exclusively by `PATCH /api/tickets/:id/status`. The frontend reads `validNextStates` from API responses — it does not hardcode allowed edges.

---

## Endpoint summary

| Method | Path | Success |
|--------|------|---------|
| `GET` | `/api/users` | 200 |
| `GET` | `/api/tickets` | 200 |
| `POST` | `/api/tickets` | 201 |
| `GET` | `/api/tickets/:id` | 200 |
| `PATCH` | `/api/tickets/:id` | 200 |
| `PATCH` | `/api/tickets/:id/status` | 200 |
| `POST` | `/api/tickets/:id/comments` | 201 |
