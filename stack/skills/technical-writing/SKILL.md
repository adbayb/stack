---
name: technical-writing
description: "Write and review project documentation: create or update docs and missing READMEs using the embedded template, and audit, review, and score documentation for accuracy, completeness, usability, and consistency; delegate ADR, RFC, PDR, and Makespec record work to its skill. Use when users ask to write, improve, review, assess, audit, or fix docs or README files, or mention or request an ADR, RFC, PDR, or Makespec record, even without naming Makespec. Requires the `makespec` skill."
license: MIT
metadata:
    author: adbayb
    repository: adbayb/stack
    requires:
        - "makespec >=1.1.2"
    version: "1.1.0"
---

# Technical Writing

Write and review project documentation grounded in inspected sources, in two modes: write (create or update documents) and review (assess existing documents, report findings, then fix only on request). Application code is out of scope; in mixed changes, review only the documentation and claims relevant to it. This skill owns general writing rules, README creation, and documentation review; the `makespec` skill owns formal decision and specification records. Repository rules override this skill, and its references win over this file on documentation-rule conflicts.

## Prerequisite

The installed `makespec` skill's `metadata.version` must satisfy the bound in this skill's `metadata.requires`. The `makespec` CLI is a separate component: verify that it is available on `PATH` and that `makespec --version` succeeds, but do not compare its version output with the skill-version bound. If the skill is missing or too old, or the CLI is not on `PATH` or does not run successfully, stop before writing or reviewing documentation and ask the user to install or update the relevant component. Do not install anything without explicit approval. A blocked review returns only a prerequisite notice naming what is missing, with **Score: not assessed (prerequisite blocked)**, and no findings.

The skill and the CLI are published in the `adbayb/makespec` repository; the user installs them by following its documentation.

After approval, load the skill, confirm its frontmatter `metadata.version` satisfies this skill's `metadata.requires`, and verify that `makespec --version` succeeds. The CLI's version is independent of the skill-version bound. Do not run `makespec init` without explicit approval, because it creates record directories and an adoption decision. Do not continue with partial prerequisites. A missing mapped reference is an incompatibility to report, not a reason to recreate Makespec guidance here.

## Acronym glossary

- **AI**: Artificial Intelligence.
- **ADR**: Architecture Decision Record.
- **ASCII**: American Standard Code for Information Interchange.
- **CLI**: Command-Line Interface.
- **ID**: identifier.
- **MUST / SHOULD / MAY**: Makespec requirement priority words.
- **RFC**: Request for Comments.
- **README**: readme file.

## Workflow

Load only the references needed for the requested artifact and mode.

### 1. Choose the mode

- Write: the user asks to create, update, or rewrite a document. Run steps 2 to 5 in order and never load the `review` references.
- Review: the user asks to review, audit, assess, or score documents. Run step 6 only.
- Unclear (for example "check the README"): ask one question before loading any reference, such as "Should I review it and report findings first, or update it directly?" Never edit documents in review mode before the report.

### 2. Establish purpose and sources

- Load `references/writing.md` for the shared prose rules and documentation-specific evidence and scope guidance.
- Inspect the target directory, relevant project instructions, existing documentation, and only the code or configuration needed to support the requested claims. Distinguish accepted commitments from proposals.

### 3. Choose the document route

- Whenever a request mentions or asks to write, review, or revise an ADR, RFC, `PDR`, or other Makespec record, load the prerequisite `makespec` skill, even if the user does not name Makespec. Delegate record structure, creation, editing, validation, status changes, and record interpretation to it. Do not duplicate its lifecycle or template rules.
- For a missing or rewritten README, load `references/readme-template.md`. Inspect repository-specific README sources when available.
- For other documentation, follow `references/writing.md` and any format already established by the project.

### 4. Draft the requested artifact

- State only supported facts; label assumptions and link relevant inspected sources. Preserve existing project terminology and avoid duplicating requirements owned by linked specifications.
- Keep the change limited to the requested document. Do not silently create decisions, specifications, or other documentation.

### 5. Validate and report

- Verify claims, local paths, links, commands, and examples against available sources. Run only documented checks that apply to the artifact; let the `makespec` skill perform record validation.
- If the Makespec skill, binary, or required project context is unavailable, stop the affected work and report the blocker rather than inventing a manual substitute. Report any checks not run.
- For a non-trivial change (a new README or guide, or changed setup, usage, or decision content), offer a review-mode pass, run in a fresh context when available; do not run it unprompted.

### 6. Review

- Load `references/review.md` and follow its steps: scope, detect with `references/review-checklist.md`, report, fix only when asked, and verify.

## Output

Write mode: state the files created or updated, the sources or assumptions that materially shaped them, and applicable validation results. Identify unresolved gaps and checks not run; omit unchanged items.

When the final write step calls for it, end with one line offering a review-mode pass (fresh context when available); run it only if the user accepts.

Review mode: the findings report defined in `references/review.md`, sent as the whole message in its exact format.

## Example

**Write request:** "Add a README for `libraries/api` using the embedded template."

**Response:** Created `libraries/api/README.md` using the embedded template, with package usage and architecture grounded in the inspected manifest and source. No unsupported features were added; links and commands were checked against the repository.

**Review request:** "Review this README for inaccurate install steps."

**Response:** `## Review findings` lists each inaccurate step with source evidence and severity, then totals, coverage per Evidence bullet, scope, verification, open questions, fix order, per-dimension scores, and the total; no fix applied.

## Missing rule?

If a documentation rule is missing or ambiguous, report the gap and consult `references/sources.md` for non-normative sources.
