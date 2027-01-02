<div align="center">
    <h1>🦦 Stack</h1>
    <strong>My opinionated scaffolding tool to ease project building</strong>
</div>
<br>
<br>

## ✨ Features

`Stack` allows creating an NPM project in a **quick**, **easy** and **opinionated** way with:

- A unified monorepo-driven and git-driven approach for all kinds of projects (single-purpose library, multiple libraries, application(s), ...)
- Support for several application templates (for now, only a default template is available, but others can be added later).
- Standardized file structure including optional folder creation such as `examples`, `packages`, ...
- Enable all project lifecycle steps with commands from the setup, check, fix, build, and test to the versioning and release.
- Built-in configuration preset setup (including Node/NPM runtime, Git ignore/hooks, [TypeScript](https://github.com/adbayb/stack/blob/main/stack/configs/typescript/), [Oxlint](https://github.com/adbayb/stack/blob/main/stack/configs/oxlint/), [Oxfmt](https://github.com/adbayb/stack/blob/main/stack/configs/oxfmt/), EditorConfig, Renovate, Changesets, and VSCode).
- A welcoming environment for users and contributors with the continuous integration setup, and the creation of `README.md`, `CONTRIBUTING.md`, and GitHub template files (including issue and pull request ones), ...
- An optimized development environment with command caching (no build needed if nothing changes).

<br>

## 🚀 Usage

This section introduces the `stack` essentials by walking through its main commands:

1️⃣ Create the NPM project via the `@adbayb/create` initializer:

```bash
# Npm
npm init @adbayb
# Pnpm
pnpm create @adbayb
```

2️⃣ Play with available commands (already set up in the generated root `package.json`):

```bash
# Setup initial requirements (including Git hooks installation)
stack install
# Clean the project
stack clean
# Check code health (static analysis including linters and types)
stack check
# Fix auto-fixable issues
stack fix
# Bump @adbayb/stack to latest and merge its template changes
stack migrate
# Start the project in production mode
stack start
# Build the project in production mode
stack build
# Build and start the project in development mode
stack watch
# Test the code execution
stack test
# Log, version, and publish package(s)
stack release
```

3️⃣ Enjoy!

<br>

## 🌍 Ecosystem

### Available configurations

- [@adbayb/stack/oxlint](https://github.com/adbayb/stack/blob/main/stack/configs/oxlint/) to align logical and stylistic rules across projects.
- [@adbayb/stack/oxfmt](https://github.com/adbayb/stack/blob/main/stack/configs/oxfmt/) to align code formatting conventions across projects.
- [@adbayb/stack/typescript](https://github.com/adbayb/stack/blob/main/stack/configs/typescript/) to align type checking and processing across projects.

### Agent skills

`@adbayb/stack` ships three [Agent Skills](https://agentskills.io/specification) for coding agents. Each owns its domain rules and applies them in two modes: write (create or change) and review (report findings, then fix on request); it asks which mode when a request is unclear.

- [software-design](https://github.com/adbayb/stack/blob/main/stack/skills/software-design/): design, write, and review clean, testable code, including pull request reviews.
- [technical-writing](https://github.com/adbayb/stack/blob/main/stack/skills/technical-writing/): write and review project documentation from the embedded README template; requires the [`makespec`](https://github.com/adbayb/makespec) skill for ADR, RFC, and PDR work.
- [context-engineering](https://github.com/adbayb/stack/blob/main/stack/skills/context-engineering/): design, write, and review skills and agent instructions such as `AGENTS.md`; requires Anthropic `skill-creator` for review evaluations.

With [pnpm 12.11.0 or later](https://pnpm.io/agent-skills), install the package as a direct dependency and approve its skills:

```bash
pnpm add -D @adbayb/stack
pnpm approve
```

If the package is already installed, run `pnpm approve`. Select `@adbayb/stack` to approve all three skills; pnpm records the approval in `pnpm-workspace.yaml`. pnpm links skills into existing agent skill directories by default. To choose directories explicitly, set `skills.dirs` in pnpm's global `config.yaml`; pnpm also offers to save this setting globally the first time you approve a skill. A project must not set non-empty `skills.dirs` in `pnpm-workspace.yaml`.

Projects scaffolded with `stack create` include `.agents/skills` and `.claude/skills`, which pnpm detects automatically.

Links use names such as `pnpm-@adbayb+stack-software-design`. Global installs and `pnpm dlx` do not link skills.

For older pnpm versions or global installation, install from the repository with:

```bash
pnpm dlx skills add adbayb/stack --skill software-design -g
pnpm dlx skills add adbayb/stack --skill technical-writing -g
pnpm dlx skills add adbayb/stack --skill context-engineering -g
```

Use `pnpm dlx` rather than `npx`: the repo's `devEngines` gate accepts pnpm only.

In this repository, `stack/skills/` is the published source and `.agents/skills` is a relative symlink to it, so local agents use the same files.

### Used technologies

- **Static code analysis**: Oxlint, Oxfmt
- **Node package manager**: PNPM
- **Task orchestration**: Turborepo
- **Release**: Changesets
- **Testing**: Vitest

### Used conventions

- [Commits](https://www.conventionalcommits.org/)
- [Scripts](https://conventionalscripts.org/)
- [File structure](#template-file-structure)

<br>

## 🏗️ Architecture

### Project creation workflow

```mermaid
flowchart TD
    N("npm init @adbayb"):::strokeWidth -- Runs --> C("@adbayb/create"):::strokeWidth
    C -- Runs --> S("@adbayb/stack create"):::strokeWidth
    S -- "Scaffolds (via template and shared configurations)" --> P("New project"):::strokeWidth
    style C fill:#daf2d7,stroke:#90cf8e
    style S fill:#daf2d7,stroke:#90cf8e
    classDef strokeWidth stroke-width:3px
```

### Template file structure

Both templates are monorepo-first: the repository root holds the tooling, and each package or application holds its own manifest. This keeps development files out of published packages.

| Template         | Package location    | Workspace folders                                        |
| ---------------- | ------------------- | -------------------------------------------------------- |
| `single-project` | `<name>/`           | `<name>`, `examples/*`, `tools/*`                        |
| `multi-projects` | `libraries/<name>/` | `applications/*`, `libraries/*`, `examples/*`, `tools/*` |

Folders other than the package are optional: remove the ones you do not use.

#### Repository root

| Name              | Content                                                                 |
| ----------------- | ----------------------------------------------------------------------- |
| `.github/`        | Workflows, issue and pull request templates, and other GitHub settings. |
| `configs/`        | Root-level tooling configuration shared across the repository.          |
| `docs/`           | Documentation supporting the root `README.md`.                          |
| `examples/`       | Usage showcases and test scenarios.                                     |
| `applications/`   | Runnable programs (web app, API, CLI, ...). `multi-projects` only.      |
| `libraries/`      | Packages imported by other packages. `multi-projects` only.             |
| `tools/`          | Internal packages and scripts acting on the repository.                 |
| `AGENTS.md`       | Instructions for coding agents.                                         |
| `CONTRIBUTING.md` | Contribution guidelines.                                                |
| `README.md`       | Symlink to the package `README.md`.                                     |

#### Package or application

| Name              | Content                                                              |
| ----------------- | -------------------------------------------------------------------- |
| `configs/`        | Configuration used at build or development time.                     |
| `dist/`           | Build output, ignored by Git.                                        |
| `docs/`           | Documentation supporting the local `README.md`.                      |
| `infrastructure/` | Reserved for applications: infrastructure provisioning code.         |
| `public/`         | Reserved for web applications: assets copied without transformation. |
| `scripts/`        | Local scripts run by the `package.json` scripts.                     |
| `src/`            | Source code targeted by the build.                                   |
| `README.md`       | Package documentation.                                               |

`infrastructure/` and `public/` are not scaffolded since the templates ship a library. Add them when you create an application.

### Template migration workflow

Projects stay in sync with their template through a 3-way merge. `stack migrate` bumps `@adbayb/stack` to its latest version (if not already installed), takes the template of the previous version as the merge base (the installed one before the bump, otherwise the one used on the remote default branch), then merges the new version's template into each project file with `git merge-file`:

- Template changes apply, local edits stay, and overlapping edits get conflict markers to resolve.
- New template files are added; files removed locally stay removed; files dropped by the template are removed only without local edits.
- Template variables (project name, description, repository, license year, and engine versions) are read back from the project: the library folder targeted by the root `README.md` symlink, its `package.json` `description`, the `origin` remote, `LICENSE`, and `devEngines`.
- The base template is downloaded with `npm pack`; pass `--from <version>` to choose the base version, for example for the first migration of a project created before `stack migrate` existed.

`stack check` (or `stack check --filter template`) fails while template changes are pending, so an upgrade cannot land unsynced: files still holding the base template that the new template changes, and files with unresolved migration conflict markers. Merged files, including template hunks declined while resolving conflicts, pass. It only fetches the remote default branch tip, skips when its `@adbayb/stack` version matches the installed one, and warns instead of failing when the remote or the npm registry cannot be reached.

<br>

## ✍️ Contribution

We're open to new contributions, you can find more details [here](https://github.com/adbayb/stack/blob/main/CONTRIBUTING.md).

<br>

## 📖 License

[MIT](https://github.com/adbayb/stack/blob/main/LICENSE "License MIT")

<br>
