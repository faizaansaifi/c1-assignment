# AI Prompts — Design

Chronological log of design-phase prompts: data model, API contract, UI flow, and architecture/validation design notes.

---

## Prompt 1 — `data-model.md`

**Prompt (verbatim summary):**  
Document MongoDB collections for User, Ticket, Comment: Mongoose schema shape (types, required, enums, defaults, indexes) with **why each index exists**; correct ObjectId references (`assignedTo`/`createdBy` on Ticket → User; `ticketId`/`createdBy` on Comment); one realistic example JSON document per collection.

**AI response:**  
Full `data-model.md`: schema tables, index rationale (`status`, text on title+description, `createdBy`, sparse `assignedTo`, `createdAt` desc, compound `ticketId+createdAt` on comments), ER diagram, referential integrity table, seed expectations, example documents.

**Accepted as-is:**  
Index set, field names aligned with project-context, example JSON.

**Asked to change:**  
None on initial write.

**Rejected outright:**  
Nothing rejected.

**Later note:**  
Search implementation uses regex, not `$text`, while text index remains defined — accepted trade-off documented in code review.

---

## Prompt 2 — `api-contract.md`

**Prompt (verbatim summary):**  
Document every REST endpoint with per-endpoint structure (Method, Path, Purpose, Request, Response, Validation Rules, Error Responses). Minimum routes: list/create/detail/patch tickets, **PATCH status** (machine enforced separately from generic PATCH), comments, users. For status errors: explicit HTTP code and body for invalid transitions (e.g. `Closed` → `In Progress`).

**AI response:**  
Comprehensive `api-contract.md`: shared types, error envelope `{ error: { code, message, details? } }`, all endpoints, `validNextStates` on detail/status responses, `INVALID_TRANSITION` details shape (`currentStatus`, `requestedStatus`, `validNextStates`), examples per status.

**Accepted as-is:**  
Error codes (**400** for `INVALID_TRANSITION`, not 409), dedicated status endpoint, forbid `status` on create/field PATCH.

**Asked to change:**  
Backend implementation prompt mentioned 409; contract and implementation both use **400** — you chose contract over the ambiguous “409 or whatever we defined” wording in the implementation prompt.

**Rejected outright:**  
Generic PATCH for status changes — design explicitly separates routes.

---

## Prompt 3 — `ui-flow.md`

**Prompt (verbatim summary):**  
Describe frontend screens JIRA-board style: board with search + status filter; detail with editable fields, status control from **backend-allowed transitions only**, comment thread; create modal with inline validation; empty/error states (no results, network banner, invalid transition message). Words + ASCII wireframe per screen.

**AI response:**  
`ui-flow.md` with navigation flow, per-screen behavior, wireframes for board, detail drawer, create modal, error surfaces, user picker behavior.

**Accepted as-is:**  
Drawer (not separate route) for detail, modal for create, `validNextStates`-driven status UI.

**Asked to change:**  
None on initial write.

**Rejected outright:**  
Hardcoded transition table in frontend — explicitly forbidden in prompt.

---

## Prompt 4 — `design-notes.md` (initial)

**Prompt (verbatim summary):**  
Write `design-notes.md`: Architecture Overview (text diagram React ↔ Express ↔ MongoDB), Frontend Design, Backend Design, Database Design, Validation Strategy, Error Handling Strategy, Testing Strategy Link (pointer to `test-strategy.md` only). Backend must describe state machine in **single module** `backend/src/domain/ticketStateMachine.js`.

**AI response:**  
Initial `design-notes.md` with architecture diagram, layer responsibilities, state machine module API (`isValidTransition` / `validNextStates` naming), validation/error sections at planning level, link to future test-strategy.

**Accepted as-is:**  
Single-module state machine principle, three-tier diagram, section structure.

**Asked to change (later validation pass):**  
Updated Validation Strategy and Error Handling Strategy to match **implemented** behavior (requireTicketId, INVALID_USER details, frontend helpers) — not original plan text. Fixed stale paths (`src/backend/` → `backend/src/`), function names (`canTransition` / `getValidNextStatuses`).

**Rejected outright:**  
Duplicating full test strategy inside design-notes — prompt said link only.
