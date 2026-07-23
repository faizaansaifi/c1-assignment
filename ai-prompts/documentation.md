# AI Prompts — Documentation

Chronological log of documentation and submission-artifact prompts (README, workflow docs, PR package, reflection, and this prompt history).

---

## Prompt 1 — Root `README.md` (must work on clean clone)

**Prompt (verbatim summary):**  
Write root `README.md`: overview, stack, prerequisites, step-by-step local setup (clone, install, MongoDB, `.env.example`, init + seed, backend + frontend, ports, tests). **Must work verbatim on clean clone** — walk through yourself and correct anything that fails.

**AI response:**  
Full README with Docker MongoDB, env table, npm scripts, state machine summary, troubleshooting. Walkthrough found: single `npm install` did not install backend/frontend deps; Vite ignored root `.env`.

**Accepted as-is:**  
Structure, ports (3001/5173), test section noting memory-server.

**Asked to change / fixes applied:**  
- Added `postinstall` in root `package.json` to install `backend/` and `src/frontend/`.  
- Set `envDir` to repo root in `vite.config.js`.

**Rejected outright:**  
Nothing rejected.

**Walkthrough limit:**  
`db:init` / `backend:start` failed with `ECONNREFUSED` when MongoDB not running — documented in troubleshooting (not a README bug).

---

## Prompt 2 — `candidate-info.md` + `tool-workflow.md`

**Prompt (verbatim summary):**  
Write `candidate-info.md` from template (leave Name/Role/dates as placeholders). Write `tool-workflow.md` answering all **11 required points** from the assessment brief (primary tool, context, requirement analysis, planning/design, code generation, validating output, testing, debugging, code review, what to avoid sharing, reusable workflow) based on **how we actually worked** — not generic boilerplate.

**AI response:**  
`candidate-info.md` with placeholders and filled project summary/tools/setup. `tool-workflow.md` with 11 numbered sections referencing real artifacts, raw test output requirement, rejected review suggestions, `project-context` paste-in strategy.

**Accepted as-is:**  
Both files; 11-point structure.

**Asked to change:**  
You fill personal fields in candidate-info before submission.

**Rejected outright:**  
Generic AI platitudes — prompt required session-specific content.

---

## Prompt 3 — `tool-usage-notes.md` (Claude-specific)

**Prompt (verbatim summary):**  
Write `tool-specific/other-tool-workflow/tool-usage-notes.md` for Claude: how `project-context.md` and `spec.md` gave persistent context; where you made AI follow spec vs free-generate; corrections/rejections; traceability requirement → design → code → test.

**AI response:**  
Detailed tool-usage-notes with tables for spec-bound work, correction examples, traceability diagram, prompt patterns.

**Accepted as-is:**  
File location under `other-tool-workflow/`.

**Asked to change:**  
None.

**Rejected outright:**  
Nothing rejected.

---

## Prompt 4 — `pr-description.md`

**Prompt (verbatim summary):**  
Write `pr-description.md` with Summary, Features Implemented, Technical Changes, Database Changes, Testing Done, AI Usage Summary, Screenshots/Demo Notes, Known Limitations, Future Improvements. Base on **what's actually in the repo**, not the original plan. Known Limitations must be honest about Stretch not done.

**AI response:**  
Full PR description with feature tables, API list, seed counts, 36/36 tests, demo script, Stretch checklist (auth, drag-drop, delete, etc.), accepted Core trade-offs.

**Accepted as-is:**  
Honest limitations section.

**Asked to change:**  
None.

**Rejected outright:**  
Claiming Stretch features shipped — explicitly avoided.

---

## Prompt 5 — `reflection.md`

**Prompt (verbatim summary):**  
Write `reflection.md`: What I Built, How I Used AI, What AI Helped With Most, **What AI Got Wrong** (must reference real moments from debugging-notes or rejected review suggestions — not vague), How I Validated, What I Would Improve, Reusable Workflow.

**AI response:**  
First-person reflection with seven specific “AI got wrong” items (dual mongoose, 404 vs 400, test assertion, speculative project-context, stale design-notes, README gaps, rejected review suggestions).

**Accepted as-is:**  
Concrete failure references.

**Asked to change:**  
None.

**Rejected outright:**  
Generic “AI sometimes hallucinates” without examples — prompt forbade it.

---

## Prompt 6 — `final-ai-usage-summary.md`

**Prompt (verbatim summary):**  
One-page rollup: AI-drafted-then-reviewed vs you-wrote-AI-reviewed vs **fully your judgment** (name specifically: state machine transition table, acceptance-criteria sign-off).

**AI response:**  
~70/20/10 split table; three buckets with named examples; bottom line on assessment signal.

**Accepted as-is:**  
Format and specificity.

**Asked to change:**  
None.

**Rejected outright:**  
Nothing rejected.

---

## Prompt 7 — Populate `ai-prompts/*.md` (this file set)

**Prompt (verbatim):**  
Go through entire conversation; populate `planning.md`, `design.md`, `implementation.md`, `testing.md`, `debugging.md`, `code-review.md`, `documentation.md`. Sort every prompt by activity type. Per entry: prompt (verbatim or tight summary), AI response summary, what you accepted, what you asked to change, what you rejected and why. **Don't compress to one-liners** — this history is what reviewers read.

**AI response:**  
These seven files.

**Accepted as-is:**  
(To be completed by you as reviewer.)

**Asked to change:**  
N/A — this is the meta prompt.

---

## Documentation artifacts map

| File | Primary prompt phase |
|------|---------------------|
| `project-context.md` | Planning |
| `spec.md`, `tasks.md` | Planning |
| `requirements-analysis.md` | Planning |
| `acceptance-criteria.md` (root) | Planning |
| `implementation-plan.md` | Planning |
| `data-model.md`, `api-contract.md`, `ui-flow.md` | Design |
| `design-notes.md` | Design (+ updated in implementation) |
| `test-strategy.md`, `test-results.md` | Testing |
| `debugging-notes.md` | Debugging |
| `code-review-notes.md`, `review-fixes.md` | Code review |
| `README.md`, `tool-workflow.md`, `pr-description.md`, `reflection.md`, `final-ai-usage-summary.md` | Documentation |
| `ai-prompts/*.md` | Documentation (this set) |

---

## Prompts intentionally omitted from this log

- **“Briefly inform the user about the task result…”** (appeared after background shell tasks) — operational, not planning/design/implementation content.  
- **Duplicate validation audit prompt** (sent twice in transcript) — same content as Implementation Prompt 7; logged once.  
- **Duplicate TicketDetailPage prompt** (lines 85 and 91 in transcript) — logged once under Implementation.
