# Database Setup Notes

MongoDB setup for the Support Ticket Management System. Schemas live in `backend/src/models/`; initialization and seed scripts are explicit and runnable.

---

## Prerequisites

- **Node.js** 18+
- **MongoDB** 6.0+ (local install or Docker)
- Project dependencies installed: `npm install` (from repo root)

---

## 1. Install and run MongoDB

### Option A — Docker (recommended)

```bash
docker run -d \
  --name support-tickets-mongo \
  -p 27017:27017 \
  -v support-tickets-mongo-data:/data/db \
  mongo:7
```

Verify:

```bash
docker ps --filter name=support-tickets-mongo
```

Stop / start later:

```bash
docker stop support-tickets-mongo
docker start support-tickets-mongo
```

### Option B — Local install (macOS Homebrew)

```bash
brew tap mongodb/brew
brew install mongodb-community@7.0
brew services start mongodb-community@7.0
```

Verify:

```bash
mongosh --eval "db.runCommand({ ping: 1 })"
```

Expected: `{ ok: 1 }`

### Option C — MongoDB Atlas (cloud)

Create a free cluster, add your IP to the allowlist, and copy the connection string. Use that as `MONGODB_URI` (see below).

---

## 2. Configure environment

From the repo root:

```bash
cp .env.example .env
```

Set `MONGODB_URI` in `.env`:

```env
MONGODB_URI=mongodb://localhost:27017/support-tickets
```

| URI | When to use |
|-----|-------------|
| `mongodb://localhost:27017/support-tickets` | Local MongoDB or Docker on default port |
| `mongodb://127.0.0.1:27017/support-tickets` | Same as above (explicit loopback) |
| `mongodb+srv://user:pass@cluster.mongodb.net/support-tickets` | Atlas (never commit real credentials) |

The database name is the path segment after the host: `support-tickets`. MongoDB creates it on first write.

---

## 3. Install Node dependencies

```bash
npm install
```

Installs `mongoose` and `dotenv` at the repo root (used by init and seed scripts).

---

## 4. Initialize collections and indexes

**Do not skip this step.** Mongoose can auto-create indexes on first app start, but this project requires an explicit init run so indexes are documented and verifiable.

```bash
npm run db:init
```

**What it does:**

1. Connects using `MONGODB_URI` (exits with clear error if connection fails)
2. Creates `users`, `tickets`, `comments` collections if missing
3. Runs `syncIndexes()` on each model per [data-model.md](../data-model.md)

**Expected output (abbreviated):**

```
[init] Starting database initialization...
[db] Connected to MongoDB (localhost:27017/support-tickets)
[init] Collection exists: users
[init] users: indexes already in sync
...
[init] Database initialization complete.
[db] Disconnected from MongoDB
```

---

## 5. Seed demo data

```bash
npm run db:seed
```

**Warning:** This **deletes all existing** `users`, `tickets`, and `comments` in the target database, then inserts fresh seed data.

**What you get:**

| Collection | Count | Notes |
|------------|-------|-------|
| `users` | 4 | Agent, Lead, Agent, Admin |
| `tickets` | 10 | All five statuses represented (including Closed and Cancelled) |
| `comments` | 10 | VPN ticket has 3 comments (oldest-first UI); spread across other tickets |

Ticket titles/descriptions are realistic support scenarios (VPN, file share, Slack, printer, etc.) for search/filter demos.

**Recommended order:** `db:init` → `db:seed`

---

## 6. Verify data persisted after restart

Persistence means data survives stopping the **API** and **MongoDB** — not an in-memory store.

### Step A — Confirm data exists

```bash
mongosh "mongodb://localhost:27017/support-tickets" --eval "
  print('users:', db.users.countDocuments());
  print('tickets:', db.tickets.countDocuments());
  print('comments:', db.comments.countDocuments());
  printjson(db.tickets.aggregate([
    { \$group: { _id: '\$status', count: { \$sum: 1 } } },
    { \$sort: { _id: 1 } }
  ]).toArray());
"
```

You should see 4 users, 10 tickets, 10 comments, and one ticket per status.

### Step B — Restart MongoDB

**Docker:**

```bash
docker restart support-tickets-mongo
```

**Homebrew:**

```bash
brew services restart mongodb-community@7.0
```

Wait a few seconds for MongoDB to accept connections.

### Step C — Re-run the count query

Run the same `mongosh` command from Step A. Counts and status breakdown must be **unchanged**.

### Step D — Spot-check a document

```bash
mongosh "mongodb://localhost:27017/support-tickets" --eval "
  printjson(db.tickets.findOne({ status: 'Cancelled' }, { title: 1, status: 1 }));
"
```

Expected: duplicate VPN ticket with `Cancelled` status.

---

## 7. Troubleshooting

| Problem | Fix |
|---------|-----|
| `[db] MONGODB_URI is not set` | Create `.env` from `.env.example` |
| `ECONNREFUSED 127.0.0.1:27017` | Start MongoDB (Docker or brew services) |
| `E11000 duplicate key` on re-seed without clear | Seed clears collections first; if interrupted, run `npm run db:seed` again |
| Text index already exists with different options | Run `npm run db:init` — `syncIndexes` reconciles |
| Wrong database / empty after seed | Check `MONGODB_URI` database name matches `support-tickets` |

---

## 8. Script reference

| Command | Script | Purpose |
|---------|--------|---------|
| `npm run db:init` | `database/schema-or-migrations/init.js` | Create collections + sync indexes |
| `npm run db:seed` | `database/seed-data/seed.js` | Load demo users, tickets, comments |

Connection helper: `backend/src/config/db.js` — used by init, seed, and (later) the Express server.

---

## 9. Indexes created (summary)

See [data-model.md](../data-model.md) for full rationale.

**users:** unique `email`, `name`  
**tickets:** `status`, text(`title`, `description`), `createdBy`, sparse `assignedTo`, `createdAt` desc  
**comments:** compound `ticketId` + `createdAt`, `createdBy`
