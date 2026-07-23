# Final AI Usage Summary

One-page rollup of how AI (Cursor Agent / Claude) was used on this assessment. Honest split: draft vs review vs human-owned judgment.

---

## AI-drafted, then reviewed and corrected by me

Most of the **implementation and supporting docs** fell here. AI produced first drafts; I verified against contracts, ran commands, and fixed or rejected what did not match.

| Area | AI drafted | I reviewed / changed |
|------|------------|-------------------|
| **Backend** | Express app, Mongoose models, Zod schemas, controllers, middleware, serializers | 404 for malformed ticket ids (`requireTicketId`); `INVALID_USER` `details`; error-handler behavior |
| **Frontend** | Board, drawer, modal, API client, CSS | `unwrapApi`, `applyApiFormErrors`, NOT_FOUND drawer close, build fixes |
| **Database** | Init script, seed data, `setup-notes.md` | Confirmed wipe-and-reload seed behavior; index list vs `data-model.md` |
| **Tests** | Jest + Supertest setup, state-machine matrix, 3 validation tests | Fixed dual-`mongoose` setup; relaxed missing-title assertion; required raw `npm test` output |
| **Planning docs** | `requirements-analysis.md`, `implementation-plan.md`, `data-model.md`, `api-contract.md`, `ui-flow.md`, `design-notes.md`, `test-strategy.md` | Synced `design-notes` to real paths (`backend/src/`, `canTransition`); updated Validation/Error sections after hardening pass |
| **Process docs** | `debugging-notes.md`, `code-review-notes.md`, `review-fixes.md`, `README.md`, `pr-description.md`, `reflection.md`, `tool-workflow.md`, `candidate-info.md` | README walkthrough fixes (`postinstall`, Vite `envDir`); rejected several review suggestions (see below) |

**Typical pattern:** prompt with a named artifact (“per `api-contract`”, “audit validation”), AI generates, I run `npm test` / `npm run build` / read diffs, iterate.

---

## I specified or wrote the intent; AI executed or reviewed

These were **my requirements or corrections**; AI turned them into files or reviewed against them.

- **Repo scaffold** — I gave the exact folder tree, placeholder files, and `.env.example` variables; AI created the structure.
- **`project-context.md`** — I listed entities, fields, transitions, and stack in the prompt; AI drafted prose, I **stripped speculative enums** (“TBD”, “e.g. Low/Medium/High”) on first pass.
- **`spec.md` / `tasks.md` / acceptance checklists** — I directed Core-only scope, section order, and “no Stretch in tasks”; AI drafted FR tables and AC wording from project-context.
- **Validation & error-handling audit** — I asked for a full pass and doc updates; AI found gaps, I accepted some fixes and **declined others**.
- **Code review prompt** — I asked for senior-engineer review with mandatory **Suggestions Rejected**; AI produced findings, I chose what to merge.
- **Test mandate** — I required integration tests for the full transition matrix and real test output in `test-results.md`; AI implemented, I validated 36/36 green.

---

## Fully under my judgment (AI did not decide)

These were **not** left for AI to invent or “improve” without explicit approval.

1. **State machine transition table** — The five legal edges, two terminal states, and rejection examples (`Resolved` → `In Progress`, `Closed` → anything, same-status no-ops) came from the **assessment brief**, captured in `project-context.md` before implementation. AI implemented `ticketStateMachine.js` from that table; it did not design alternate paths. I would have rejected any extra transition or client-side bypass.

2. **Core vs Stretch scope** — No auth, no drag-and-drop, no delete, no pagination in this delivery. AI was instructed to keep Stretch out of `tasks.md`; I did not expand scope when AI suggested hardening (optimistic locking, `$text` search, shared constants package).

3. **Acceptance-criteria sign-off** — Checklists in `acceptance-criteria.md` and `tool-specific/other-tool-workflow/acceptance-criteria.md` are for **my** tick-off against running software. AI expanded criteria into Validation/Error/Testing/Docs sections on instruction, but **pass/fail judgment** is mine (manual demo, test run, contract read-through).

4. **Rejected review suggestions** — Documented in `code-review-notes.md`: no `$text` search swap, no monorepo shared status package, no `updateTicket` 404 reordering, no stripping `validNextStates` from list responses, no `UserPicker` loading spinner in this PR. AI recommended; I declined with rationale.

5. **Architectural non-negotiables** — Backend-only transition enforcement; dedicated `PATCH /:id/status`; `status` forbidden on create/field-update; `createdBy` / `assignedTo` field names; no secrets in repo. Stated in project-context; AI was told to flag conflicts, not resolve them silently.

6. **“Paste real test output”** — When AI summarized “all passing,” I required the actual `npm test` log for `test-results.md`. That editorial standard was mine, not AI’s default.

---

## Bottom line

| Share of work (rough) | Description |
|----------------------|-------------|
| **~70%** | AI-drafted code and docs, reviewed and often corrected by me |
| **~20%** | My prompts, structure, and corrections; AI as author or reviewer |
| **~10%** | Domain rules, scope, sign-off, and explicit rejections — **my judgment only** |

AI made this assessment **feasible in the time box** (boilerplate, tests, doc chain). The **assessment signal** — correct state machine, contract-faithful errors, honest scope — depended on me **not** accepting every draft: fixing the Mongoose test bug, 404 vs 400, README on a clean clone, and recording what I chose not to build.

**Primary tool:** Cursor (Agent mode). **Context strategy:** `project-context.md` + chained specs in git, not chat memory alone.

Further detail: [tool-workflow.md](tool-workflow.md) · [reflection.md](reflection.md) · [tool-specific/other-tool-workflow/tool-usage-notes.md](tool-specific/other-tool-workflow/tool-usage-notes.md)
