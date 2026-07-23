# Candidate Information

**Name:** [Your name]  
**Role:** [Your role]  
**Primary Technology Stack:** React (Vite), Node.js, Express, MongoDB (Mongoose), Jest + Supertest

**Primary AI Tool Used:** Cursor (Agent mode)  
**Project Option Selected:** Support Ticket Management System (Core scope)

**Assessment Start Date:** [YYYY-MM-DD]  
**Submission Date:** [YYYY-MM-DD]

---

## Project Summary

Built a full-stack internal Support Ticket Management System: a kanban board where seeded users create tickets, search/filter the list, edit ticket fields, add comments, and move tickets through a **backend-enforced** five-state lifecycle (`Open` → `In Progress` → `Resolved` → `Closed`, with `Cancelled` as an alternate exit). The signature requirement is a pure state machine module — transition rules exist in exactly one place; the frontend reads `validNextStates` from the API and never hardcodes allowed edges.

Deliverables include working backend and frontend, MongoDB init/seed scripts, 36 integration tests (state machine matrix + validation), and supporting documentation (`api-contract.md`, `test-strategy.md`, `debugging-notes.md`, `code-review-notes.md`, root `README.md`).

---

## Tools Used

| Tool | How it was used |
|------|-----------------|
| **Cursor** | Primary AI pair-programmer across planning, implementation, validation pass, tests, review, and docs |
| **Node.js / npm** | Backend runtime; root scripts for DB init, seed, backend, frontend, and tests |
| **MongoDB** | Persistent storage; Docker or local install for development |
| **Jest + Supertest** | API integration tests against the real Express app |
| **mongodb-memory-server** | In-memory MongoDB for tests — dev database not touched |
| **Zod** | Request validation at the Express route boundary |
| **Git** | Version control; `.env` gitignored |

---

## Setup Summary

From a clean clone (repo root):

1. `npm install` — installs root, `backend/`, and `src/frontend/` dependencies
2. `cp .env.example .env` — configure `MONGODB_URI`, `PORT`, `VITE_API_BASE_URL`
3. Start MongoDB (Docker: `mongo:7` on port 27017)
4. `npm run db:init` → `npm run db:seed`
5. `npm run backend:start` (port **3001**) and `npm run frontend:dev` (port **5173**) in separate terminals
6. `npm test` — 36 tests, no local MongoDB required

Full instructions: [README.md](README.md) · Database detail: [database/setup-notes.md](database/setup-notes.md)
