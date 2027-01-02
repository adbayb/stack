---
name: context-engineering
description: "Design, write, and review Agent Skills and the agent instructions that route to them, so every skill follows one anatomy and one set of writing rules. Use whenever creating or editing a skill (SKILL.md, references, scripts, frontmatter, or description), turning a workflow into a skill, splitting or merging skills, or editing agent instruction files such as AGENTS.md, even for a small trigger, step, or rule tweak, and whenever asked to review, audit, score, or assess skills or instructions (including pull requests and diffs) for duplication, rule ownership, conflicting precedence, trigger quality, anatomy drift, actionability, or size budgets. Owns skill anatomy, naming, trigger writing, rule ownership, progressive disclosure, scenario checks, and review scoring. Requires the `skill-creator` skill."
license: MIT
metadata:
    author: adbayb
    repository: adbayb/stack
    requires:
        - "skill-creator"
    version: "1.2.0"
---

# Context Engineering

Own how agent instructions are shaped, worded, placed, checked, and reviewed: skills with one shared anatomy, and instruction files such as `AGENTS.md` with one set of writing rules. Two modes: write (create or change instructions) and review (assess existing instructions or a diff, report findings, then fix only on request). Domain rules stay with the skills that own them. Application code, including the code inside `scripts/`, is out of scope: in mixed changes, review only the instruction files and their claims about code. Repo rules override this skill; rule references win over this file and the review references on rule conflicts.

## Prerequisite

Review mode requires `skill-creator`, declared in `metadata.requires`, for executed evaluations; write mode does not. If review mode is chosen and it is unavailable, stop before reviewing and ask the user to install it from the `anthropics/skills` repository.

When blocked, return only a prerequisite notice naming what is missing, with **Score: not assessed (prerequisite blocked)**; give no findings or score and do no partial review. Install only with explicit approval, then load it and confirm `eval-viewer/generate_review.py` exists before resuming; a missing mapped file is an incompatibility to report.

## Acronym glossary

- **HTML**: HyperText Markup Language.
- **MCP**: Model Context Protocol.
- **XML**: Extensible Markup Language.

## Workflow

Skip a step only with a stated reason. When updating a skill, keep its name and folder. Ask when a wrong guess is costly; otherwise choose the sensible default and state it.

### 1. Choose the mode

- Write: the user asks to create, change, split, or merge a skill or instruction file. Run steps 2 to 6 in order and never load the `review` references. For an instruction file that is not a skill, such as `AGENTS.md`, run steps 3 and 6, plus steps 2 and 5 when the change alters which skill a request loads.
- Review: the user asks to review, audit, assess, or score existing instructions or a diff touching them. Run step 7 only.
- Unclear (for example "look at this skill"): ask one question before loading any reference, such as "Should I review it and report findings first, or change it directly?" Never edit in review mode before the report.

### 2. Capture intent

- Extract what the conversation already shows (steps, corrections, inputs, outputs) before asking; when updating, capture only what the change affects.
- Settle what the skill enables, which requests should and should not load it, its output, and its prerequisites.
- For changes to behavior, triggers, or workflow, collect 2 or 3 realistic requests and 1 near miss; for wording-only updates, only the scenarios affected.

### 3. Place every rule

- Load `references/writing.md`; give each new or changed rule one canonical owner before drafting, and apply its ownership guidance to consumer files such as `AGENTS.md`.
- Extend an existing skill when the request fits its trigger and workflow; create a skill only for a distinct trigger or workflow.

### 4. Write to the anatomy

- Load `references/anatomy.md`; write the frontmatter, then the body sections in the shared order.
- Keep `SKILL.md` a router: detailed rules go to references, repeated deterministic work to `scripts/`, and files copied into results to `assets/`.

### 5. Check the scenarios

- Load `references/evaluation.md` and run the checks it scales to the change, starting with a walk of each captured request and near miss; fix the instructions, not the scenarios, until every walk ends with the response the `Output` section defines.

### 6. Validate and update consumers

- Run the repository's instruction checks (frontmatter, links, budgets, glyphs, mirrored copies) and fix every failure; without such checks, verify the changed files against the loaded references by hand and say so.
- Update consumers of a changed contract: dependent skills, `AGENTS.md` files, install docs, guards, and version metadata per the repository's versioning rule.
- For a non-trivial contract change (a new skill, or a changed trigger, workflow, or prerequisite), offer a review-mode pass, run in a fresh context when available; do not run it unprompted.

### 7. Review

- Pass the prerequisite gate, then load `references/review.md` and follow its steps: scope, detect with `references/review-checklist.md`, evaluate behavior, report, fix only when asked (through steps 3 to 6), and verify.

## Output

Write mode: close with a short skill note, also for draft-only work, omitting unchanged items and not pasting rule text.

- Skill: name, trigger summary, and why it is new or an extension.
- Ownership: rules added, moved, or linked, each with its canonical owner.
- Files: skill files and consumers touched.
- Verification: scenario walks and checks actually performed, with results; state plainly which checks were not run.

When the final write step calls for it, end with one line offering a review-mode pass (fresh context when available); run it only if the user accepts.

Review mode: the findings report defined in `references/review.md`, sent as the whole message in its exact format.

## Example

Write request: "Turn our release checklist into a skill."

- Skill: `release-checklist`; loads for release preparation and changelog review, not for routine version bumps.
- Ownership: release commands stay in `AGENTS.md`; the skill links to them and owns only the checklist workflow.
- Files: `release-checklist/SKILL.md` with one checklist reference, plus the install docs.
- Verification: 3 requests and 1 near miss walked; 20 trigger queries route as intended; skill checks pass.

Review request: "Review the trigger change in `skills/refund/SKILL.md`." Response: `## Review findings` with one Minor Actionability finding, coverage per Evidence bullet, scope, verification, executed evaluations with the HTML report path, open questions, fix order, criterion scores, and **Total score: 9/10**; no fix applied.

## Missing rule?

If a rule is missing or ambiguous, report the gap and follow `references/sources.md`.
