# Support Ticket Management System

Internal kanban-style app for creating, searching, filtering, and progressing support tickets through a backend-enforced status lifecycle. Users are seeded in the database and selected via a header picker — there is no login or user-management UI.

## Tech stack

| Layer | Technology |
|-------|------------|
| Frontend | React 19, Vite 6 |
| Backend | Node.js, Express 4 |
| Database | MongoDB 6+ with Mongoose 8 |
| Validation | Zod (request schemas) |
| Tests | Jest, Supertest, mongodb-memory-server |

## Features (Core)

- Kanban board with five status columns
- Create tickets, edit fields, add comments
- Search by title/description; filter by status
- Status changes via dedicated endpoint — transitions enforced by a pure state machine module
- Consistent JSON error envelope on all API failures

### Status state machine

Legal transitions (all others return **400** `INVALID_TRANSITION`):

| From | To |
|------|-----|
| Open | In Progress, Cancelled |
| In Progress | Resolved, Cancelled |
| Resolved | Closed |
| Closed | *(terminal)* |
| Cancelled | *(terminal)* |

New tickets always start as **Open**. Status cannot be set on create or field-update — use `PATCH /api/tickets/:id/status`.

---

## Prerequisites

- **Node.js** 18 or later (`node -v`)
- **npm** 9+ (ships with Node)
- **MongoDB** 6.0+ for local development — [Docker](#1-start-mongodb) is the quickest option on macOS/Linux/Windows

> **Tests only?** `npm test` uses an in-memory MongoDB (`mongodb-memory-server`) and does **not** require a running MongoDB instance.

---

## Local setup

All commands below are run from the **repository root** (the folder that contains this `README.md`, `package.json`, and `.env.example`).

### 1. Clone and install

```bash
git clone <repository-url> support-ticket-app
cd support-ticket-app
npm install
```

`npm install` at the root also installs dependencies for `backend/` and `src/frontend/` (via `postinstall`).

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env` if needed. Defaults work for local MongoDB on the standard port:

| Variable | Default | Purpose |
|----------|---------|---------|
| `PORT` | `3001` | Express API port |
| `MONGODB_URI` | `mongodb://localhost:27017/support-tickets` | MongoDB connection string |
| `NODE_ENV` | `development` | Node environment |
| `VITE_API_BASE_URL` | `http://localhost:3001/api` | Frontend API base URL (build + dev) |

The database name is the path segment in the URI (`support-tickets`). MongoDB creates it on first write.

**Never commit `.env`** — it is gitignored. Only `.env.example` belongs in the repo.

For MongoDB Atlas, replace `MONGODB_URI` with your `mongodb+srv://…` connection string (add your IP to the Atlas allowlist).

### 3. Start MongoDB

**Docker (recommended):**

```bash
docker run -d \
  --name support-tickets-mongo \
  -p 27017:27017 \
  -v support-tickets-mongo-data:/data/db \
  mongo:7
```

Verify the container is running:

```bash
docker ps --filter name=support-tickets-mongo
```

Stop / start later:

```bash
docker stop support-tickets-mongo
docker start support-tickets-mongo
```

**macOS (Homebrew):**

```bash
brew tap mongodb/brew
brew install mongodb-community@7.0
brew services start mongodb-community@7.0
```

More options (Atlas, troubleshooting): [database/setup-notes.md](database/setup-notes.md).

### 4. Initialize the database

Creates collections and syncs indexes (required before first use):

```bash
npm run db:init
```

Expected output includes:

```text
[db] Connected to MongoDB (localhost:27017/support-tickets)
[init] Database initialization complete.
```

If you see `ECONNREFUSED 127.0.0.1:27017`, MongoDB is not running — go back to step 3.

### 5. Seed demo data

```bash
npm run db:seed
```

**Warning:** This deletes all existing `users`, `tickets`, and `comments` in the target database, then inserts fresh demo data (4 users, 10 tickets across all five statuses, 10 comments).

### 6. Start the backend

In one terminal:

```bash
npm run backend:start
```

Expected output:

```text
[db] Connected to MongoDB (localhost:27017/support-tickets)
[server] API listening on http://localhost:3001
```

Quick health check:

```bash
curl http://localhost:3001/api/health
# {"status":"ok"}
```

### 7. Start the frontend

In a **second** terminal (repo root):

```bash
npm run frontend:dev
```

Expected output:

```text
  VITE v6.x.x  ready in … ms
  ➜  Local:   http://localhost:5173/
```

Open **http://localhost:5173** in your browser.

The Vite dev server proxies `/api` → `http://localhost:3001`, so the app works with the default `VITE_API_BASE_URL` from `.env`.

### 8. Use the app

1. **Select a user** in the header (“Acting as”) — required before creating tickets or posting comments.
2. Browse the kanban board; click a card to open the detail drawer.
3. Use **+ New Ticket** to create a ticket (starts as Open).
4. Change status from the detail drawer using the “Move to” dropdown (options come from the API’s `validNextStates`).
5. Search and filter from the toolbar.

---

## Default ports

| Service | Port | URL |
|---------|------|-----|
| Frontend (Vite dev) | **5173** | http://localhost:5173 |
| Backend (Express API) | **3001** | http://localhost:3001/api |
| MongoDB | **27017** | `mongodb://localhost:27017/support-tickets` |

---

## Running tests

From the repo root:

```bash
npm test
```

- Uses **Jest + Supertest** against the real Express app.
- Uses **mongodb-memory-server** — no local MongoDB required; your dev database is not touched.
- First run may take longer while the in-memory MongoDB binary downloads.

Expected result:

```text
Test Suites: 2 passed, 2 total
Tests:       36 passed, 36 total
```

See [test-strategy.md](test-strategy.md) and [test-results.md](test-results.md) for coverage details.

---

## npm scripts reference

| Command | Description |
|---------|-------------|
| `npm install` | Install root, backend, and frontend dependencies |
| `npm run db:init` | Create collections and sync indexes |
| `npm run db:seed` | Load demo users, tickets, and comments |
| `npm run backend:start` | Start Express API (`PORT` from `.env`, default 3001) |
| `npm run frontend:dev` | Start Vite dev server (port 5173) |
| `npm run frontend:build` | Production build → `src/frontend/dist/` |
| `npm test` | Run integration test suite |

---

## Project layout

```text
├── backend/src/          Express API, models, state machine, validation
├── src/frontend/src/     React UI (board, detail drawer, create modal)
├── database/             Init script, seed data, setup notes
├── tests/                  Jest integration tests
├── .env.example            Environment template (copy to .env)
├── api-contract.md         REST API reference
├── data-model.md           MongoDB schemas and indexes
└── design-notes.md         Architecture and validation strategy
```

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| `ECONNREFUSED` on `db:init` or backend start | Start MongoDB (Docker or local service) |
| `[db] MONGODB_URI is not set` | Run `cp .env.example .env` from repo root |
| Empty user picker | Run `npm run db:seed`; check backend is running |
| Frontend cannot reach API | Ensure backend is on port 3001; check `curl http://localhost:3001/api/health` |
| `Cannot find module 'express'` | Run `npm install` from repo root (installs backend deps) |
| Tests hang on first run | Wait for mongodb-memory-server download; re-run `npm test` |

---

## Further reading

- [database/setup-notes.md](database/setup-notes.md) — MongoDB install, verification, persistence checks
- [api-contract.md](api-contract.md) — endpoints, request/response shapes, error codes
- [acceptance-criteria.md](acceptance-criteria.md) — full verification checklist
