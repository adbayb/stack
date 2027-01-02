# Review Mode

Load only in review mode (`SKILL.md` step 7), after the `skill-creator` prerequisite gate passes. This file owns the review procedure, report, and fix policy; `review-checklist.md` owns the dimensions, evidence, severity, and scoring; `anatomy.md`, `writing.md`, and `evaluation.md` own the rules and win on conflicts.

## Steps

Never run installs, publishes, or releases while reviewing, except installing or updating explicitly approved prerequisites with the commands in `SKILL.md`.

### 1. Scope

- Confirm the target (skills, `AGENTS.md` files, other agent instruction files, or a diff touching them) and non-goals; keep the scope bounded but audit everything inside it exhaustively, slice by slice for a broad target.
- Map the instruction graph: always-loaded files, skill descriptions, `SKILL.md` routes, references, prerequisites, and standalone copies with their guards.
- Run the repository's instruction checks (skill and template tests) to establish a baseline; record checks that cannot run.

### 2. Detect

Read `review-checklist.md` for the dimension map, evidence, severity, and scoring. Load only the mapped rule references in scope, apply their rules first, then the audit deltas.

**Exhaustive depth.** A shallow pass is a failed review. Read every in-scope file in full and run each dimension's evidence prompts against each file. For every Evidence bullet in `review-checklist.md`, record a finding, a "checked, clean" note with the evidence examined, or an inapplicability reason. Report every distinct root cause, including Minors and unresolved investigation questions that are not confirmed findings or score deductions, then sweep each dimension once more for missed items before reporting. Do not pad: each row needs evidence and an owning rule.

Trace each rule to its owner and every consumer: skills, `AGENTS.md` files, templates, docs, and tests. Walk the checklist counterexamples through the text.

Record each finding as a `## Report` table row, grading severity with `review-checklist.md`. If no rule matches, record a gap under Open questions with a proposed rule for its canonical owner instead of inventing one.

### 3. Evaluate skill behavior

- For every skill target, including review-only requests, load `skill-creator` and `evaluation.md`; execute representative evaluations using `skill-creator`. Loading the prerequisite, scenario walks, and repository checks do not substitute for executed runs.
- Before running evaluations, track generating and verifying the HTML report as a separate task. After grading, use `skill-creator`'s `eval-viewer/generate_review.py` to generate the report; use its static HTML mode when a browser/server is unavailable.
- Write prompts and assertions before running; retain them with outputs, grading results, and available execution transcripts in a session workspace outside the shipped skill. Use fresh contexts and paired baseline runs for new skills, behavior changes, or disputed results; ordinary unchanged-skill reviews still require executed evaluations.
- If execution is unavailable or fails, report the blocker and mark the review incomplete; do not substitute a claimed success or install tools without approval.

### 4. Report before fixing

Send the full `## Report` below, scores included, as its own message before editing. If the request is review-only, stop there. Otherwise, ask whether the user approves the proposed fixes before starting; an explicit request to fix identified issues authorizes fixes only within that stated scope. Ask separately before expanding scope or making destructive changes not explicitly authorized.

### 5. Fix with minimal blast radius

- Fix only present gaps: add no skills, sections, or rules unless a finding requires them; removing duplicated text is in scope.
- Fix Blockers first, then Majors. Fix cheap Minors in touched files as a separate change; park the rest in the report. Do not create a commit unless asked.
- Fix order: delete duplicated or conflicting text while keeping the canonical owner; link consumers to it; repair triggers and routes; then tighten wording.
- Edit the owner first, then consumers, guards, and version metadata per the repository's versioning rule.
- Keep changes to triggers, workflows, or prerequisites separate from wording cleanups.

### 6. Verify

- Re-run the baseline checks, then the checks that `evaluation.md` requires for the fixes.
- Re-scan touched files against `review-checklist.md`; no new violations. Describe blocked or unrun checks plainly; never claim a clean review from a partial scan.
- Before declaring a skill review complete, confirm step 3 has saved execution evidence and an HTML report containing every executed evaluation and its grades; open the report when possible and include its link or path in the final response. Missing evidence, failed generation, or missing evaluations/grades means an incomplete review, even when there are no findings or edits. If opening fails, provide the HTML link or path and state the limitation.

## Report

A prerequisite-blocked notice (`SKILL.md`) replaces this report. The report is the whole message: it starts at `## Review findings` and ends at the total score, with no preamble, closing question, or extra section. Before sending, check it against this section and load any mapped reference still unread. Use these headings in this order:

```markdown
## Review findings

| #   | Location                   | Severity | Criterion(s)  | Issue                                                                                                                              | Solution                  |
| --- | -------------------------- | -------- | ------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| 1   | `skills/refund/SKILL.md:3` | Major    | Actionability | The trigger rule in `writing.md` is unmet: the description omits a common request phrasing, so that request may not load the skill | Add the missing phrasing. |

**Totals:** 0 Blocker, 0 Major, 1 Minor.

### Coverage

| Dimension | Evidence item | Disposition (finding number, clean with evidence examined, or inapplicable with reason) |

### Scope

Reviewed and skipped dimensions, unaudited files, mapped references loaded, findings outside scope, and repo rules that override a skill rule.

### Verification

What ran, and what was reproduced or traced without execution.

### Evaluation

Executed evaluations with their grades and the HTML report path, or the blocker that stopped them.

### Open questions

Unresolved investigation questions and rule gaps, each gap with a proposed rule and its owner. Unscored. Write "None." when there are none.

### Fix order

Every finding number, highest leverage first, plus anything that needs approval.

### Scores

| Criterion | Score |
**Total score: ?/10**
```

- **Location:** full repo-relative path of each place, never a bare file name.
- **Criterion(s):** every affected scoring criterion, by its name in `review-checklist.md`.
- **Issue:** exactly one sentence with the violated rule, the evidence, and its consequence; cite the rule instead of pasting it. **Solution:** a fix direction only.
- **Coverage:** one row per Evidence bullet of every dimension in scope; a bullet listing several checks names the evidence examined for them in its disposition.
- **Scores:** always, even with no findings; score the five criteria per `review-checklist.md` and mark incomplete verification provisional. When nothing can be assessed, write **Score: not assessed** with the blocker. No findings: say so and skip fixes.

When fixing, close with a second message:

- List every row of the first table by its number as fixed or open, with what changed per owner and the reason an item stays open (approval, missing information, outside the scope). Never drop a row, lower its severity, or move it to a note because it was not fixed. Add a row for anything the fixes revealed or introduced.
- Give verification results, then score again from the rows still open. Name the open Blockers and Majors beside the updated total.

## Example

Request: "Audit the trigger change in `skills/refund/SKILL.md`." The whole response is the report: `## Review findings` with one row.

| #   | Location                   | Severity | Criterion(s)  | Issue                                                                                                                              | Solution                  |
| --- | -------------------------- | -------- | ------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| 1   | `skills/refund/SKILL.md:3` | Minor    | Actionability | The trigger rule in `writing.md` is unmet: the description omits a common request phrasing, so that request may not load the skill | Add the missing phrasing. |

It continues with `**Totals:** 0 Blocker, 0 Major, 1 Minor.`, then `### Coverage` (one row per in-scope Evidence bullet), `### Scope` (dimensions B and F reviewed, A, C, D, and E skipped with reasons), `### Verification`, `### Evaluation` (grades and `session/eval.html`), `### Open questions` ("None."), `### Fix order`, `### Scores`, and **Total score: 9/10**. Review-only, so no fix follows.
