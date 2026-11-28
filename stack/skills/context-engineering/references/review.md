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

Record each finding as a `## Report` table row, grading severity with `review-checklist.md`. If no rule matches, report a gap and propose a rule for its canonical owner instead of inventing one.

### 3. Evaluate skill behavior

- For every skill target, including review-only requests, load `skill-creator` and `evaluation.md`; execute representative evaluations using `skill-creator`. Loading the prerequisite, scenario walks, and repository checks do not substitute for executed runs.
- Before running evaluations, track generating and verifying the HTML report as a separate task. After grading, use `skill-creator`'s `eval-viewer/generate_review.py` to generate the report; use its static HTML mode when a browser/server is unavailable.
- Write prompts and assertions before running; retain them with outputs, grading results, and available execution transcripts in a session workspace outside the shipped skill. Use fresh contexts and paired baseline runs for new skills, behavior changes, or disputed results; ordinary unchanged-skill reviews still require executed evaluations.
- If execution is unavailable or fails, report the blocker and mark the review incomplete; do not substitute a claimed success or install tools without approval.

### 4. Report before fixing

Present the `## Report` below before editing. If the request is review-only, stop there. Otherwise, ask whether the user approves the proposed fixes before starting; an explicit request to fix identified issues authorizes fixes only within that stated scope. Ask separately before expanding scope or making destructive changes not explicitly authorized.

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

```markdown
## Review findings

| #   | Location       | Severity | Criterion(s) | Issue                                                                                                                  | Solution                       |
| --- | -------------- | -------- | ------------ | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| 1   | `AGENTS.md:42` | Major    | Ownership    | The `writing.md` ownership rule is violated by conflicting version guidance, so agents may apply different bump rules. | Keep one owner and link to it. |
```

For each finding, name the scoring criterion or criteria it affects. Write each Issue as one sentence: the owning `context-engineering` rule, then the contradicting text and the agent decision it changes; cite the rule instead of pasting its prose. Keep each Solution to a fix direction.

Then include severity totals; a coverage ledger with one disposition for every in-scope Evidence bullet (finding IDs, checked-clean evidence examined, or reason inapplicable); reviewed/skipped dimensions; out-of-scope files; verification limits; evaluation results and HTML report path; and a recommended fix order. Keep evidence and verification limits in prose; do not add categorical verification labels or table columns. List unresolved investigation questions separately from findings and exclude them from scoring. Always include the five criterion scores and **Total score: ?/10** using `review-checklist.md`, even when scoring was not requested or there are no findings; mark incomplete verification provisional. No findings: say so and skip fixes. When fixing, close with what changed per owner, what was left and why, verification results, and the updated score.

## Example

Request: "Audit the trigger change in `skills/refund/SKILL.md`." Response starts with `## Review findings`.

| #   | Location                   | Severity | Criterion(s)  | Issue                                                                                                                                   | Solution                  |
| --- | -------------------------- | -------- | ------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| 1   | `skills/refund/SKILL.md:3` | Minor    | `B. Triggers` | The `writing.md` trigger rule is unmet because the description omits a common request phrasing, so that request may not load the skill. | Add the missing phrasing. |

- Totals: 1 Minor, 0 Major, 0 Blocker. Coverage ledger: `B` Evidence -> finding 1 (common phrasing); checked near misses and prerequisite wording. `F` Evidence -> checked clean (mapped paths/commands, scenario walk, 20 trigger queries with held-out results, grades/report). Reviewed `B`/`F`; skipped `A`/`C`/`D`/`E`; no other in-scope files. No incomplete checks or investigation gaps.
- Evaluation: prompts, assertions, outputs, and grades at `session/eval`; HTML report: `session/eval.html`.
- Criteria: Consistency 2/2, Ownership 2/2, Actionability 1/2, Proportionality 2/2, Verification 2/2. **Total score: 9/10.** Fix order: add the phrasing. Audit-only; no fix applied.
