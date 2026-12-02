---
"@adbayb/stack": minor
---

Improve `stack migrate` template merging:

- Apply template file renames (such as `.github/workflows/conventional_commit.yml` to `conventional-commit.yml`): the file is moved, with its local edits merged, instead of keeping both files.
- Report files the template change cannot apply to without losing local edits (dropped or binary files) as kept, to review manually, instead of skipping them silently or failing.
- Remove folders left empty by removed or renamed files.
- Detect the multi-projects template from the root `README.md` symlink, so a renamed `libraries` folder is followed.
- Carry template executable bits over to new files and to files whose bit the template changed, unless changed locally.
