---
"@adbayb/stack": minor
---

Apply template file renames in `stack migrate`: a file moved by the template (such as `.github/workflows/conventional_commit.yml` to `conventional-commit.yml`) is moved in the project, with its local edits merged, instead of keeping both files.
