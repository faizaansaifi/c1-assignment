# Data Model

MongoDB collections for the Support Ticket Management System. Field names in API JSON match [project-context.md](tool-specific/other-tool-workflow/project-context.md). In Mongoose, MongoDB stores `ObjectId` references; serializers expose them as string `id` values in API responses.

**Collections:** `users` · `tickets` · `comments`

---

## ID strategy

| Layer | Convention |
|-------|------------|
| MongoDB | `_id` — `ObjectId`, auto-generated |
| API JSON | `id` — string (`_id.toString()`) via `toJSON` transform or virtual |
| References | `assignedTo`, `createdBy`, `ticketId` stored as `ObjectId`; serialized as string ids in JSON |

```javascript
// Typical toJSON transform on each schema
schema.set('toJSON', {
  virtuals: true,
  transform(_doc, ret) {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});
```

---

## User

**Collection name:** `users`  
**Purpose:** Seeded internal staff; referenced by tickets and comments. No runtime user CRUD.

### Mongoose schema shape

| Field | Mongoose type | Required | Default | Constraints / enum |
|-------|---------------|----------|---------|------------------|
| `_id` | `ObjectId` | auto | — | Primary key; exposed as `id` in JSON |
| `name` | `String` | **yes** | — | `trim: true`, min length 1 |
| `email` | `String` | **yes** | — | `trim: true`, lowercase, unique |
| `role` | `String` | **yes** | — | Enum: `Agent`, `Lead`, `Admin` (seed-defined; display only in Core) |

### Indexes

| Index | Keys | Options | Why |
|-------|------|---------|-----|
| `email_1` | `{ email: 1 }` | `unique: true` | Prevents duplicate seeded users; supports lookup by email if needed later |
| `name_1` | `{ name: 1 }` | — | Fast sorted list for `GET /api/users` (picker ordered by name) |

### Schema (reference)

```javascript
const userSchema = new Schema(
  {
    name:  { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    role:  { type: String, required: true, enum: ['Agent', 'Lead', 'Admin'] },
  },
  { timestamps: false }
);

userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ name: 1 });
```

### Example document (API JSON)

```json
{
  "id": "66a1b2c3d4e5f6789012345a",
  "name": "Priya Sharma",
  "email": "priya.sharma@company.internal",
  "role": "Agent"
}
```

---

## Ticket

**Collection name:** `tickets`  
**Purpose:** Support issue tracked through the status lifecycle.

### Mongoose schema shape

| Field | Mongoose type | Required | Default | Constraints / enum |
|-------|---------------|----------|---------|------------------|
| `_id` | `ObjectId` | auto | — | Exposed as `id` in JSON |
| `title` | `String` | **yes** | — | `trim: true`, min length 1, max length 200 |
| `description` | `String` | **yes** | — | `trim: true`, min length 1, max length 5000 |
| `priority` | `String` | **yes** | — | Enum: `Low`, `Medium`, `High` |
| `status` | `String` | **yes** | `Open` | Enum: `Open`, `In Progress`, `Resolved`, `Closed`, `Cancelled` |
| `assignedTo` | `ObjectId` | **no** | `null` | `ref: 'User'` — optional assignee |
| `createdBy` | `ObjectId` | **yes** | — | `ref: 'User'` |
| `createdAt` | `Date` | auto | — | Set on insert (`timestamps`) |
| `updatedAt` | `Date` | auto | — | Updated on every save (`timestamps`) |

> **Status strings** must match project-context exactly, including the space in `In Progress`. Do not store `InProgress`.

### References

| Field | References | Cardinality |
|-------|------------|-------------|
| `assignedTo` | `User._id` | 0..1 (optional) |
| `createdBy` | `User._id` | 1 (required) |

### Indexes

| Index | Keys | Options | Why |
|-------|------|---------|-----|
| `status_1` | `{ status: 1 }` | — | Fast status filter on `GET /api/tickets?status=...` and kanban column queries |
| `title_text_description_text` | `{ title: 'text', description: 'text' }` | — | Keyword search across title and description (`$text` on list endpoint) |
| `createdBy_1` | `{ createdBy: 1 }` | — | Efficient lookup of tickets created by a given user (reporting / future filters) |
| `assignedTo_1` | `{ assignedTo: 1 }` | sparse | Fast lookup of tickets assigned to a user; sparse because many tickets are unassigned |
| `createdAt_-1` | `{ createdAt: -1 }` | — | Stable default sort (newest first) when listing tickets |

> **Text index alternative:** For a very small assessment dataset, case-insensitive regex on `title`/`description` with a compound index `{ title: 1, description: 1 }` is acceptable if full-text search is not wired up. Prefer the text index when using `$text` search.

### Schema (reference)

```javascript
const ticketSchema = new Schema(
  {
    title:       { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    priority:    { type: String, required: true, enum: ['Low', 'Medium', 'High'] },
    status:      {
      type: String,
      required: true,
      enum: ['Open', 'In Progress', 'Resolved', 'Closed', 'Cancelled'],
      default: 'Open',
    },
    assignedTo:  { type: Schema.Types.ObjectId, ref: 'User', default: null },
    createdBy:   { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true } // createdAt, updatedAt
);

ticketSchema.index({ status: 1 });
ticketSchema.index({ title: 'text', description: 'text' });
ticketSchema.index({ createdBy: 1 });
ticketSchema.index({ assignedTo: 1 }, { sparse: true });
ticketSchema.index({ createdAt: -1 });
```

### Example document (API JSON)

Populated refs shown as string ids; API may also expand to nested user summaries on detail endpoints.

```json
{
  "id": "66a1b2c3d4e5f6789012345b",
  "title": "VPN drops every 20 minutes on macOS",
  "description": "User reports VPN disconnects after ~20 min idle. Reproduced on Sonoma 14.5 with corporate client v3.2.",
  "priority": "High",
  "status": "In Progress",
  "assignedTo": "66a1b2c3d4e5f6789012345c",
  "createdBy": "66a1b2c3d4e5f6789012345a",
  "createdAt": "2026-07-22T09:14:00.000Z",
  "updatedAt": "2026-07-22T11:02:33.000Z"
}
```

---

## Comment

**Collection name:** `comments`  
**Purpose:** Threaded discussion on a ticket; create-only in Core scope.

### Mongoose schema shape

| Field | Mongoose type | Required | Default | Constraints / enum |
|-------|---------------|----------|---------|------------------|
| `_id` | `ObjectId` | auto | — | Exposed as `id` in JSON |
| `ticketId` | `ObjectId` | **yes** | — | `ref: 'Ticket'` |
| `message` | `String` | **yes** | — | `trim: true`, min length 1, max length 2000 |
| `createdBy` | `ObjectId` | **yes** | — | `ref: 'User'` |
| `createdAt` | `Date` | auto | — | Set on insert (`timestamps: { createdAt: true, updatedAt: false }`) |

Comments are not updated in Core — no `updatedAt`.

### References

| Field | References | Cardinality |
|-------|------------|-------------|
| `ticketId` | `Ticket._id` | 1 (required) |
| `createdBy` | `User._id` | 1 (required) |

### Indexes

| Index | Keys | Options | Why |
|-------|------|---------|-----|
| `ticketId_1_createdAt_1` | `{ ticketId: 1, createdAt: 1 }` | — | Fast fetch of all comments for a ticket sorted oldest-first (`GET /api/tickets/:id/comments`) |
| `createdBy_1` | `{ createdBy: 1 }` | — | Optional: lookup comments by author (low priority for Core) |

> The compound `{ ticketId, createdAt }` index is the critical one — every comment list query filters by `ticketId` and sorts by `createdAt`.

### Schema (reference)

```javascript
const commentSchema = new Schema(
  {
    ticketId:  { type: Schema.Types.ObjectId, ref: 'Ticket', required: true },
    message:   { type: String, required: true, trim: true, maxlength: 2000 },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

commentSchema.index({ ticketId: 1, createdAt: 1 });
commentSchema.index({ createdBy: 1 });
```

### Example document (API JSON)

```json
{
  "id": "66a1b2c3d4e5f6789012345d",
  "ticketId": "66a1b2c3d4e5f6789012345b",
  "message": "Asked user to try split tunneling off — will update after their next call.",
  "createdBy": "66a1b2c3d4e5f6789012345c",
  "createdAt": "2026-07-22T10:45:12.000Z"
}
```

---

## Entity relationship diagram

```
┌─────────────┐
│    User     │
│  (_id/id)   │
└──────┬──────┘
       │
       │ createdBy (required)
       │ assignedTo (optional)
       ▼
┌─────────────┐       ticketId (required)
│   Ticket    │◄──────────────────────┐
│  (_id/id)   │                       │
└─────────────┘                       │
                                      │
                               ┌──────┴──────┐
                               │   Comment   │
                               │  (_id/id)   │
                               └──────┬──────┘
                                      │
                               createdBy (required)
                                      │
                                      ▼
                               ┌─────────────┐
                               │    User     │
                               └─────────────┘
```

---

## Referential integrity

Mongoose does not enforce foreign keys at the database level. The application layer must:

| Check | On | Error |
|-------|-----|-------|
| `createdBy` exists | `POST /api/tickets`, `POST .../comments` | 400 `INVALID_USER` |
| `assignedTo` exists (when provided) | `POST` / `PATCH` tickets | 400 `INVALID_USER` |
| `ticketId` exists | `POST .../comments` | 404 `NOT_FOUND` |

Orphan comments after ticket delete are out of Core scope (no ticket delete in spec). If delete is added later, use `onDelete` cascade or application-level cleanup.

---

## Seed data expectations

Minimum seed content for demo and acceptance testing:

| Collection | Minimum | Notes |
|------------|---------|-------|
| `users` | 3 | Mix of roles; used by picker |
| `tickets` | 8+ | At least one ticket per status (`Open` … `Cancelled`) |
| `comments` | 5+ | At least one ticket with multiple comments (oldest-first UI) |

Seed scripts live in `database/seed-data/`. Use the same status enum strings as the schema.
