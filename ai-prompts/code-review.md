# AI Prompts — Code Review

Chronological log of formal code-review prompts and how suggestions were accepted, deferred, or rejected.

---

## Prompt 1 — Senior-engineer PR review

**Prompt (verbatim):**  
Do a critical code review of backend and frontend as if you were a **senior engineer reviewing my PR, not the author**. Check specifically:

- Duplicated state-machine logic outside `ticketStateMachine.js`
- Missing indexes promised in `data-model.md`
- Inconsistent error response shapes
- Hardcoded secrets / connection strings
- Components fetching data with no loading/error state

Write findings to `code-review-notes.md`:

- AI-Assisted Review Summary  
- My Review Observations  
- Changes Made After Review  
- Suggestions Rejected (and why)

**Require at least one real “Suggestions Rejected” entry** — if you suggest something and I disagree, record that instead of applying everything automatically.

**AI response:**  
Full `code-review-notes.md`:

- **Verdict:** Transition logic correctly centralized; all indexes present on schemas.  
- **Findings:** Status label duplication (4 places), regex vs unused text index, `validNextStates` on list responses, malformed JSON without `details`, `PATCH` user-before-ticket ordering, `UserPicker` no loading state.  
- **Changes Made After Review:** Table of seven fixes (many already done in validation pass).  
- **Suggestions Rejected:** Five items with rationale ($text, shared package, 404 reorder, locking, strip list `validNextStates`).

**Accepted as-is:**  
Review structure, state-machine pass, index verification, secrets clean bill of health, identification of real gaps.

**Asked to change:**  
You did not ask AI to auto-apply all suggestions — explicit instruction to record rejections.

**Rejected outright (AI suggestions — your decision):**

| # | Suggestion | Why you rejected |
|---|------------|------------------|
| 1 | Switch search to MongoDB `$text` | Regex fine at seed scale; data-model allows it; no user-visible win |
| 2 | Shared `@app/constants` for status strings | No shared build step in Core; frontend must not import transition edges |
| 3 | Reorder `updateTicket` to 404 before user check | Edge case not in AC; low risk for no-auth demo |
| 4 | Optimistic locking on status | Last-write-wins assumed in requirements-analysis |
| 5 | Remove `validNextStates` from list serialization | Single serializer preferred; negligible bloat |

**Why this mattered:**  
Demonstrates you used AI as reviewer, not autopilot — judgment recorded in repo.

---

## Prompt 2 — Apply agreed review fixes

**Prompt (verbatim):**  
Apply the fixes we agreed on from `code-review-notes.md`. Then write `review-fixes.md` listing each fix with one-line before/after and which file changed.

**AI response:**  
Verified seven agreed fixes already in codebase; wrote `review-fixes.md`; ran `npm test` (36/36). Did **not** implement rejected suggestions.

**Accepted as-is:**  
`review-fixes.md` table; verification run.

**Asked to change:**  
N/A — fixes were largely from prior validation pass; this prompt formalized documentation.

**Rejected outright:**  
All five “Suggestions Rejected” items — intentionally left unchanged.

---

## Review findings vs validation pass (overlap)

Several “Changes Made After Review” were implemented **before** the formal review prompt (validation audit):

- `requireTicketId`  
- `INVALID_USER` details  
- `unwrapApi` / `applyApiFormErrors`  
- NOT_FOUND drawer behavior  
- Test mongoose singleton  

The review **confirmed** those fixes and added **new** deferred items (UserPicker loading, `$text`, etc.) without requiring immediate action.

---

## Open items after review (still in codebase)

Documented as accepted debt:

- `UserPicker` — error state but no loading indicator  
- Regex search while text index exists  
- `validNextStates` on list items vs api-contract list example  
- `updateTicket` may return `INVALID_USER` before `NOT_FOUND` for ghost ticket ids  

These are honest limitations in `pr-description.md` and `reflection.md`.
