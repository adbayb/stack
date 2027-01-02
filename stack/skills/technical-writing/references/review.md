# Review Mode

Load only in review mode (`SKILL.md` step 6). This file owns the review procedure, report, and fix policy; `review-checklist.md` owns the dimensions, evidence, severity, and scoring; `writing.md` and `readme-template.md` own the documentation rules, and the `makespec` skill owns record structure and lifecycle.

## Steps

Never edit documents during a review-only request. Do not change decisions, specifications, or application code as part of a document fix.

### 1. Scope

- Confirm the requested documents and intended audience or task. Read each in scope fully, plus only directly relevant records, sources, instructions, and project context.
- Establish the verification baseline using applicable documented checks. Record unavailable sources and checks before assessing claims.

### 2. Detect

- Read `review-checklist.md` for the audit dimensions, evidence threshold, severity, and scoring.
- Load `writing.md` for evidence and usability, and `readme-template.md` for README structure. Apply only relevant references.
- Whenever the request mentions or covers an ADR, RFC, `PDR`, or other Makespec record, use the `makespec` skill for record structure and lifecycle validation, even if the user does not name Makespec. Report its results separately from documentation findings.
- Trace material claims, links, examples, and commands to their sources. For every in-scope checklist item, record a finding, checked-clean evidence, or an inapplicability reason. Treat unsupported suspicion as an investigation question, not a confirmed finding. If no rule matches a defect, record a gap under Open questions with a proposed rule instead of inventing one.

### 3. Report before fixing

- Send the full `## Report` below, scores included, as its own message before the first edit. If the request is review-only, stop after the report.
- Fix only when requested. Ask before deleting documentation, changing accepted records, or broadening the audited scope.

### 4. Fix and verify

- Correct only confirmed documentation defects in scope; preserve intended meaning and clearly distinguish facts, accepted commitments, proposals, and assumptions.
- Re-run applicable checks, recheck changed claims and links, then send the second message `## Report` defines.

## Report

A prerequisite-blocked notice (`SKILL.md`) replaces this report. The report is the whole message: it starts at `## Review findings` and ends at the total score, with no preamble, closing question, or extra section. Before sending, check it against this section and load any mapped reference still unread. Use these headings in this order:

```markdown
## Review findings

| #   | Location       | Severity | Criterion(s)                  | Issue                                                                                                                | Solution                              |
| --- | -------------- | -------- | ----------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| 1   | `README.md:42` | Major    | C. Structure and completeness | The documented command is absent from the inspected package scripts, so readers cannot follow the setup instructions | Replace it with the verified command. |

**Totals:** 0 Blocker, 1 Major, 0 Minor.

### Coverage

| Criterion | Evidence item | Disposition (finding number, clean with evidence examined, or inapplicable with reason) |

### Scope

Reviewed and skipped dimensions, unread documents and unavailable sources, references loaded, findings outside scope, record validation results, and repo rules that override a skill rule.

### Verification

What ran, and what was reproduced or traced without execution.

### Open questions

Unresolved investigation questions and rule gaps, each gap with a proposed rule and its owner. Unscored. Write "None." when there are none.

### Fix order

Every finding number, highest leverage first, plus anything that needs approval.

### Scores

| Criterion | Score |
**Total score: ?/10**
```

- **Location:** full repo-relative path of each place, never a bare file name.
- **Criterion(s):** the letter and full heading title from `review-checklist.md`.
- **Issue:** exactly one sentence with the violated rule, the evidence, and its consequence; cite the rule instead of pasting it. **Solution:** a fix direction only.
- **Coverage:** one row per Evidence bullet of every dimension in scope; a bullet listing several checks names the evidence examined for them in its disposition.
- **Scores:** always, even with no findings; calculate the total with the checklist formula and mark incomplete verification provisional. When nothing can be assessed, write **Score: not assessed** with the blocker. No findings: say so and skip fixes.

When fixing, close with a second message:

- List every row of the first table by its number as fixed or open, with what changed and the reason an item stays open (approval, missing information, outside the scope). Never drop a row, lower its severity, or move it to a note because it was not fixed. Add a row for anything the fixes revealed or introduced.
- Give verification results, then score again from the rows still open. Name the open Blockers and Majors beside the updated total.

## Example

**Request:** "Review this README for inaccurate install steps and fix them."

**Response:** First, the full report with every heading of `## Report`, one row per inaccurate step with source evidence and severity. Then the fixes, replacing only unsupported commands, and a second message listing each row as fixed or open, verification results, and the updated total.
