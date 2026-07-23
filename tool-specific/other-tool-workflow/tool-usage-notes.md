# Tool Usage Notes — Claude

Notes on how **Claude** (via Cursor Agent) was used for this assessment, with emphasis on `project-context.md` and `spec.md` as anchors, spec-driven implementation, corrections, and end-to-end traceability.

---

## Role of `project-context.md`

`tool-specific/other-tool-workflow/project-context.md` was written **before any application code**, on explicit instruction that it would be pasted at the top of future sessions. That framing changed how Claude behaved: the doc is labeled *source of truth* and instructs the model to **flag contradictions** instead of silently picking an interpretation.

What it locked in persistently:

| Topic | What Claude had to honor |
|-------|--------------------------|
| Entities | Only `User`, `Ticket`, `Comment` with exact field names (`createdBy`, `assignedTo`, not `*Id` suffixes) |
| Users | Seeded only — no user-management UI or API |
| State machine | Five legal edges, two terminal states, explicit rejection examples (`Resolved` → `In Progress`, `Closed` → anything) |
| Stack | React + Vite, Express, MongoDB + Mongoose, Jest + Supertest |
| Non-negotiables | Backend validation, no committed secrets, real persistence |

Because later prompts said “based on `project-context.md`” rather than re-stating the domain, Claude could implement handlers and UI without re-inventing entities or transitions each turn. When `design-notes.md` was first drafted with wrong paths (`src/backend/`, `isValidTransition`), that drifted from both project-context and the actual tree (`backend/src/`, `canTransition`) — a correction pass aligned docs to the context doc and code.

The conflict-resolution rule in project-context mattered in practice: when Zod returned **400** for malformed ticket ids but the contract implied **404**, Claude was steered to match project-context + `api-contract.md`, not defend the first implementation.

---

## Role of `spec.md`

`spec.md` translated project-context into **numbered functional requirements** (FR-U*, FR-T*, FR-C*, etc.), in/out of scope tables, and technical constraints. It became the bridge between “what the business wants” and “what to build this sprint.”

How it constrained Claude vs free-generation:

1. **Scope fence** — Stretch features (auth, drag-and-drop, delete, pagination) are listed as out of scope. Implementation prompts referenced Core only; `tasks.md` was kept Stretch-free on instruction.

2. **Testable FRs** — e.g. FR-T13 (field update must not change `status`) directly drove `forbiddenStatusBodySchema` and a separate `PATCH /:id/status` route instead of a single generic PATCH.

3. **Explicit UX rules** — FR-U4 (block create/comment without selected user) drove client-side guards in `CreateTicketModal` and `TicketDetailPage`, not only server validation.

4. **Authority chain** — Spec states project-context wins on conflict. Claude was not asked to “design a ticket system”; it was asked to implement **this** spec’s FR list.

Typical prompt pattern after spec existed:

> “Build the full backend per `api-contract.md`.”  
> “Scaffold the React board per `ui-flow.md`.”  
> “Audit validation and error handling; update `design-notes.md` to match implementation.”

Those are **spec- and contract-bound** tasks, not open-ended generation.

---

## Where I made Claude follow a spec (not free-generate)

| Prompt / phase | Spec anchor | What Claude was not allowed to improvise |
|----------------|-------------|------------------------------------------|
| Scaffold repo | User-provided folder list | Empty placeholder files had to exist even with no content |
| `project-context.md` | Assessment field list | Entity fields and transitions exactly as given; speculative enums removed after pushback |
| `spec.md`, `tasks.md`, acceptance criteria | project-context + brief | Core-only; 11 AC items in checklist form |
| `api-contract.md`, `data-model.md` | spec FRs | Endpoint shapes, error codes, indexes before coding |
| State machine module | project-context transition table | Pure module; no transitions in routes or frontend |
| Backend API | api-contract | Error envelope, `validNextStates`, dedicated status endpoint |
| Frontend board | ui-flow + spec FR-T4–T10 | Five columns, debounced search, `validNextStates` from API only |
| Validation pass | acceptance-criteria Validation/Error sections | 404 for bad ticket ids, `INVALID_USER` details, frontend unwrap helpers |
| Tests | test-strategy + AC-T* | Mandatory state machine integration matrix; mongodb-memory-server |
| README | acceptance-criteria Documentation | Walk through setup verbatim; fix what fails |

Free-generation was limited to **internal structure** (file names under `backend/src/`, component split, Zod vs Joi choice) as long as behavior matched the written contracts.

---

## Where I corrected or rejected Claude’s output

### Corrections (accepted and fixed)

| Issue | Claude’s initial behavior | My correction | Result |
|-------|---------------------------|---------------|--------|
| project-context content | Added “e.g. Low/Medium/High” and other TBD notes | Strip speculation; match assessment spec exactly | Canonical entity doc |
| Malformed ticket `:id` | Zod param validation → **400** | Match api-contract → **404** `NOT_FOUND` | `requireTicketId` middleware |
| `INVALID_USER` errors | Message only, no `details` | Field-level `details` for UI mapping | `assertUserExists` + form helpers |
| Frontend mutations | Used `data.ticket` without checks | Unwrap or throw on missing payload | `unwrapApi.js` |
| Create modal errors | Duplicate banner + field error on `INVALID_USER` | Centralize in `applyApiFormErrors` | Single error path |
| Test setup | Root `mongoose` vs backend `mongoose` | Same singleton as models | Tests pass (36/36) |
| Missing-title test | Expected `/title/i` in message | Assert `details.title` exists (Zod `"Required"`) | Assertion matches Zod |
| README setup | Single `npm install` insufficient; Vite ignored root `.env` | `postinstall` + `envDir` in Vite config | Clean-clone path works |
| design-notes | Stale paths and function names | Update Validation/Error sections to match code | Docs match implementation |

### Rejections (documented, not applied)

From the code review pass — Claude suggested; I **declined** and recorded why in `code-review-notes.md`:

- Switch search to MongoDB `$text` (regex acceptable at seed scale per data-model)
- Shared constants package across frontend/backend (scope/tooling cost)
- Reorder `updateTicket` to 404 before user validation (edge case, not in AC)
- Optimistic locking on status (last-write-wins is assumed for Core)
- Strip `validNextStates` from list responses (single serializer preferred)

I also asked for **raw `npm test` output**, not a summary — when Claude paraphrased “all passing,” I required the actual log for `test-results.md`.

---

## Traceability: requirement → design → code → test

Traceability in this repo is **file-linked**, not ticket-ID bureaucracy. A reviewer can follow the chain without chat history.

```
project-context.md          ← canonical domain + state machine
        ↓
requirements-analysis.md    ← understanding, assumptions, edge cases
        ↓
spec.md (FR-*)              ← Core functional requirements
        ↓
acceptance-criteria.md      ← AC-* verification checklist
        ↓
┌───────────────────────────────────────────────────┐
│  Design layer (parallel, all pre-implementation) │
├───────────────────────────────────────────────────┤
│  api-contract.md    endpoints, errors, shapes    │
│  data-model.md      schemas, indexes             │
│  ui-flow.md         screens, interactions        │
│  design-notes.md    architecture, validation     │
│  implementation-plan.md / tasks.md               │
└───────────────────────────────────────────────────┘
        ↓
Code
  backend/src/domain/ticketStateMachine.js   ← project-context transitions
  backend/src/controllers/ticketController.js  ← FR-T*, api-contract
  backend/src/validation/schemas.js          ← AC-V*
  src/frontend/src/...                       ← ui-flow, FR-U4, FR-T4–T14
        ↓
test-strategy.md            ← mandatory integration tier
        ↓
tests/tickets.stateMachine.test.js           ← AC-5, AC-6, AC-T1–T2
tests/tickets.validation.test.js             ← AC-V*, AC-T6
test-results.md             ← recorded green run
```

### Worked examples

| Requirement | Design | Code | Test |
|-------------|--------|------|------|
| **FR-T15** — only legal transitions succeed (spec §4.5) | api-contract `INVALID_TRANSITION` details | `canTransition()` in controller | `LEGAL_TRANSITIONS` table in `tickets.stateMachine.test.js` (5 cases) |
| **FR-T16** — illegal transitions rejected (spec §4.5) | project-context rejection examples | `AppError('INVALID_TRANSITION', …)` | Full invalid matrix + explicit `Resolved` → `In Progress` |
| **FR-T2** — create defaults to Open | api-contract POST /tickets | `Ticket.create({ status: 'Open' })` | `POST /api/tickets creates a ticket with status Open` |
| **AC-V6** — invalid `createdBy` → 400 `INVALID_USER` | api-contract error table | `assertUserExists` | `tickets.validation.test.js` |
| **AC-E7/E8** — missing ticket → 404 | api-contract | `requireTicketId`, `NOT_FOUND` in controllers | State machine tests use real ObjectIds; 404 on missing implied by middleware |
| **FR-U4** — no user → block create/comment | ui-flow | Disabled submit + hint in modal/detail | Manual / UI (not automated in Core) |

`tasks.md` mirrors the same phases for execution tracking; `debugging-notes.md` and `code-review-notes.md` capture where implementation initially diverged from design and how it was brought back.

---

## What worked well with Claude for this project

1. **Writing context + spec before code** — Reduced rework on field names, transitions, and scope creep.

2. **Naming artifacts in prompts** — “Per `api-contract.md`” is more reliable than repeating requirements in chat.

3. **Single-risk modules first** — State machine before kanban UI prevented the most common assessment failure mode.

4. **Dedicated audit prompts** — Validation/error pass and code review caught issues feature prompts missed (404 vs 400, unwrap helpers).

5. **Rejecting suggestions explicitly** — Prevents Claude from re-proposing the same “improvements” and documents engineering judgment.

6. **Tests as contract proof** — Integration tests trace directly to project-context’s transition table; unit tests alone would not have caught the dual-Mongoose setup bug.

---

## Related files

| File | Purpose |
|------|---------|
| [project-context.md](./project-context.md) | Session paste-in; domain source of truth |
| [spec.md](./spec.md) | Core FRs and scope boundary |
| [tasks.md](./tasks.md) | Implementation checklist |
| [acceptance-criteria.md](./acceptance-criteria.md) | Given/When/Then verification |
| [../../tool-workflow.md](../../tool-workflow.md) | Full 11-point workflow (all tools) |
| [../../code-review-notes.md](../../code-review-notes.md) | Rejected suggestions |
| [../../debugging-notes.md](../../debugging-notes.md) | Fix narratives |
