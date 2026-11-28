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
- Trace material claims, links, examples, and commands to their sources. For every in-scope checklist item, record a finding, checked-clean evidence, or an inapplicability reason. Treat unsupported suspicion as an investigation question, not a confirmed finding.

### 3. Report before fixing

- Present findings using `## Report`. If the request is review-only, stop after the report.
- Fix only when requested. Ask before deleting documentation, changing accepted records, or broadening the audited scope.

### 4. Fix and verify

- Correct only confirmed documentation defects in scope; preserve intended meaning and clearly distinguish facts, accepted commitments, proposals, and assumptions.
- Re-run applicable checks, recheck changed claims and links, then report fixes, what remains, verification results, coverage, and updated scores.

## Report

```markdown
## Review findings

| #   | Location          | Severity | Dimension                     | Issue                                                                                                                 | Solution                              |
| --- | ----------------- | -------- | ----------------------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| 1   | `README.md#usage` | Major    | C. Structure and completeness | The documented command is absent from the inspected package scripts, so readers cannot follow the setup instructions. | Replace it with the verified command. |

Totals: <Blocker>, <Major>, <Minor>. Coverage: <dimensions checked, skipped, and why>.
Verification: <checks and limits>.
Scores: <A-F criterion scores>.
**Total score: <score>/10**
```

For no findings, say so and still report coverage and scores. Explain unconfirmed questions separately. When fixing, close with the changes, remaining items and reasons, and verification results before the updated score.

## Example

**Request:** "Review this README for inaccurate install steps and fix them."

**Response:** Findings identify each inaccurate step with source evidence and severity; requested fixes replace only unsupported commands. The report lists applicable checks, remaining gaps, per-dimension scores, and the updated total.
