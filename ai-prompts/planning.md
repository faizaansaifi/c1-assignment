# AI Prompts — Planning

Chronological log of planning-phase prompts: scaffold, domain context, requirements, acceptance criteria, and implementation planning. Meta prompts (“briefly inform the user…”) are omitted.

---

## Prompt 1 — Repository scaffold

**Prompt (verbatim summary):**  
Set up `c1-practical-assessment` for a full-stack Support Ticket Management System (React/Vite, Node/Express, MongoDB/Mongoose). Use the `cursor-workflow` convention. Create the full folder tree including empty placeholder files (`README.md`, `requirements-analysis.md`, `ai-prompts/*.md`, `tool-specific/cursor-workflow/` and `other-tool-workflow/`, `src/frontend`, `src/backend`, `tests/`, `database/`, etc.), `.gitignore`, and `.env.example` with `PORT`, `MONGODB_URI`, `VITE_API_BASE_URL`. Do not skip empty files.

**AI response:**  
Created `ai-practical-assessment/` with the complete directory structure, minimal `README.md`, root `.gitignore` (node_modules, dist, `.env`, coverage), `.env.example`, and empty placeholders for all listed docs. Initialized git. Noted scaffold used `src/backend/` paths in the tree while later implementation settled on `backend/src/`.

**Accepted as-is:**  
Folder structure, `.gitignore`, `.env.example`, placeholder files, git init.

**Asked to change / follow-up:**  
Later prompts moved implementation to `backend/src/` (not `src/backend/`). Planning docs were updated to match actual layout.

**Rejected outright:**  
Nothing rejected on this prompt.

---

## Prompt 2 — `project-context.md` (source of truth)

**Prompt (verbatim summary):**  
Write `tool-specific/other-tool-workflow/project-context.md` as the persistent session paste-in doc. Include: business context; entities and fields exactly as specified (User, Ticket, Comment); state machine with all five legal transitions and explicit rejection rule; note this is the hardest/most important piece; tech stack; non-negotiables (backend validation, no secrets, real MongoDB); instruction to flag contradictions rather than silently pick one interpretation.

**AI response:**  
Drafted a thorough `project-context.md` with entity tables, transition table, terminal states, rejection examples (`Resolved` → `In Progress`, `Closed` → anything), stack table, and non-negotiables.

**Accepted as-is:**  
Overall structure, transition table (from your specification), conflict-resolution rule, stack choices.

**Asked to change:**  
First draft added speculative notes (“e.g. Low, Medium, High”, “TBD in seed data”) on fields you had already defined. You corrected: strip speculation; match the assessment spec exactly.

**Rejected outright:**  
AI-invented enum hints and nullable assumptions not in your prompt.

**Why it mattered:**  
This file became the anchor for every later prompt (“per project-context”, “per api-contract”). Keeping it exact prevented drift.

---

## Prompt 3 — Core `spec.md`, `tasks.md`, workflow acceptance criteria

**Prompt (verbatim):**  
Based on `project-context.md`, write `tool-specific/other-tool-workflow/spec.md` (Core only, no Stretch) and `tasks.md` (ordered: database, backend API, state machine, frontend, validation, error handling, search/filter, testing, docs — **no Stretch in tasks**). Also create `tool-specific/other-tool-workflow/acceptance-criteria.md` with the 11 Core criteria from the brief in checklist form.

**AI response:**  
Produced `spec.md` with FR tables, in/out of scope, API surface summary; `tasks.md` as phased checklists; `acceptance-criteria.md` AC-1 through AC-11 in Given/When/Then form. Derived AC wording from project-context when the brief file was not in the repo.

**Accepted as-is:**  
Core scope boundary, task section ordering, 11 AC items, FR numbering scheme.

**Asked to change:**  
None on this prompt specifically; later root `acceptance-criteria.md` superseded/expanded the workflow copy.

**Rejected outright:**  
Including Stretch tasks in `tasks.md` — explicitly forbidden in prompt.

---

## Prompt 4 — `requirements-analysis.md`

**Prompt (verbatim summary):**  
Write `requirements-analysis.md` with sections: Selected Project Option, My Understanding (first person — why state machine is the signature piece), Functional Requirements, NFRs, Assumptions, Clarifications (PO questions), Edge Cases (thorough: concurrent updates, comments on closed tickets, empty search, invalid assignee, whitespace titles, etc.). Base on `project-context.md` and `spec.md`.

**AI response:**  
First-person “My Understanding” framing workflow correctness vs CRUD; numbered FR/NFR tables; assumptions (priority enum, `In Progress` spacing, last-write-wins); 12 PO clarification questions; edge-case tables for state machine, validation, concurrency, UI.

**Accepted as-is:**  
Structure, edge-case thoroughness, state-machine-as-signature framing.

**Asked to change:**  
None recorded.

**Rejected outright:**  
Nothing rejected.

---

## Prompt 5 — Root `acceptance-criteria.md` (expanded)

**Prompt (verbatim):**  
Write root `acceptance-criteria.md` with sections Core, Validation, Error Handling, Testing, Documentation — each a checkbox list. Include the 11 Core criteria plus implied items (e.g. 400 on invalid transition with clear message, README verified from clean clone).

**AI response:**  
Created AC-1–AC-11 (Core), AC-V1–AC-V15 (Validation), AC-E1–AC-E13 (Error Handling), AC-T1–AC-T9 (Testing), AC-D1–AC-D8 (Documentation).

**Accepted as-is:**  
Section breakdown and expansion beyond the brief’s 11 items.

**Asked to change:**  
Used **400** (not 422) for invalid transitions to match `api-contract.md` — consistent with later implementation.

**Rejected outright:**  
Nothing rejected.

---

## Prompt 6 — `implementation-plan.md`

**Prompt (verbatim summary):**  
Write `implementation-plan.md`: Overview, Task Breakdown, Milestones, **AI Usage Plan** (realistic use of AI vs where you will NOT lean on it — e.g. you write the state machine table yourself), Risks (state machine duplicated in frontend/backend), Mitigation (backend single source of truth).

**AI response:**  
Phased plan: DB → API skeleton → state machine before frontend → CRUD → UI → search → tests/docs. AI Usage Plan described boilerplate vs human-owned transition rules. Risks section on client/server transition drift and mitigation via `validNextStates` from API.

**Accepted as-is:**  
Build order (state machine before general frontend), risk/mitigation pairing.

**Asked to change:**  
None on initial draft.

**Rejected outright:**  
Nothing rejected — this document encoded your intent before heavy implementation.

**Note for reviewers:**  
The plan said you would write the transition table yourself; in practice you **specified** it in `project-context.md` and had AI implement `ticketStateMachine.js` from that table — implementation followed your spec, not AI-invented rules.
