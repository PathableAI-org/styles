# PathAble Styles

The PathAble design system: brand tokens, CSS and component classes, a React
component library, and a Storybook for the styles package. It is a pnpm workspace.

## Packages

| Package                                                         | What it is                                                                                                                                                                    |
| --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`@pathableai/styles`](packages/styles/)                        | The source of truth for PathAble visual design: tokens, fonts, icons, compiled CSS, and `.pathable-*` component and utility classes built on USWDS.                           |
| [`@pathableai/react`](packages/react/)                          | React components that wrap `@pathableai/styles`. It depends on the styles package; consumers install only `@pathableai/react` and import `@pathableai/react/styles.css` once. |
| [`packages/storybook-contracts`](packages/storybook-contracts/) | Private, renderer-neutral behavior checks.                                                                                                                                    |
| [`fixtures`](fixtures/)                                         | Private canonical HTML for each static styles component, one file per state, and the checks that validate it.                                                                 |

Both published packages are versioned independently with
[Changesets](.changeset/README.md).

## Workspaces

Each folder in `pnpm-workspace.yaml` is a workspace with its own
`package.json`, and the repository root is one too.

| Workspace                             | Folder                             | Entry point                                                                                                                                                       |
| ------------------------------------- | ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@pathableai/styles`                  | `packages/styles`                  | Its published exports map: compiled CSS, installed component pages and assets                                                                                     |
| `@pathableai/react`                   | `packages/react`                   | Its published exports map: the components and `./styles.css`                                                                                                      |
| `@pathable/storybook-contracts`       | `packages/storybook-contracts`     | The package root                                                                                                                                                  |
| `@pathableai/component-pages`         | `components`                       | The package root ([Reading pages from code](components/README.md#reading-pages-from-code))                                                                        |
| `@pathableai/fixtures`                | `fixtures`                         | The reader, `readFixtures` ([Reading fixtures from code](fixtures/README.md#reading-fixtures-from-code))                                                          |
| `@pathableai/harness`                 | `harness`                          | `./axe` and `./modules`; only the root depends on it                                                                                                              |
| `@pathableai/component-docs`          | `scripts/component-docs`           | Its `component-docs` bin and one subpath per shared module ([README](scripts/component-docs/README.md))                                                           |
| `@pathableai/behaviour-specification` | `packages/behaviour-specification` | The package root: the feature parser and `behaviourOf` ([README](packages/behaviour-specification/README.md))                                                     |
| `@pathableai/behaviour-harness`       | `packages/behaviour-harness`       | `./axe-rules`, for the fixture check, and `./oracle`, for the root's guardrail paths; root scripts call the rest ([README](packages/behaviour-harness/README.md)) |
| `@pathableai/tooling`                 | `packages/tooling`                 | `./claude-code-hook`, `./git`, `./github-cli`, `./markdown`, `./packed-package`, as TypeScript source ([README](packages/tooling/README.md))                      |
| `@pathableai/styles-build`            | `packages/styles-build`            | Its `styles-build` bin, and `./css` for the styles package's JavaScript scripts ([README](packages/styles-build/README.md))                                       |
| `@pathable/root`                      | the repository root                | `./packed-packages`                                                                                                                                               |
| `@pathable/storybook`                 | `apps/storybook`                   | Its package scripts                                                                                                                                               |
| `@pathable/bundler-smoke`             | `apps/bundler-smoke`               | Its package scripts                                                                                                                                               |

Two rules hold across them. ESLint enforces the imports on every linted
file, tests included:

- **Reach another workspace only by its package name, through its exports
  map.** Never import from another workspace's folder by relative path
  (`import-x/no-relative-packages`), and never build a path into it from code
  or a package script: call its package script with
  `pnpm --filter <name> <script>`, and find its published files by package
  resolution. A workspace's own files, tests included, may import each other
  by relative path. Code that addresses the repository tree by repository
  path, such as a git pathspec, and unpublished build outputs are not
  workspace interfaces, and neither is tool configuration.
- **Declare every workspace you import** in the importing workspace's
  `package.json` (`import-x/no-extraneous-dependencies`). Only the bundler
  smoke app's consumer sources are left out of this rule: they resolve
  against the packed packages its test installs.

The declared dependencies form no cycle: no workspace other than the root
depends on `@pathableai/harness`, and the docs generator, `@pathableai/component-docs`,
depends only on the component pages, the fixture data and the behaviour
specification reader, a leaf that depends on no workspace. The component pages
workspace, `@pathableai/component-pages`, depends on `@pathableai/tooling`,
also a leaf. Both the generator and that workspace are TypeScript source.
`@pathableai/styles-build` depends only on the component pages and the docs
generator, and `@pathableai/styles` depends on it.
`@pathableai/behaviour-harness` depends on `@pathableai/component-docs`
(`markup-contract.mjs` imports `@pathableai/component-docs/css-modules`),
which keeps the graph acyclic because the docs generator depends on no
harness. pnpm's
`disallowWorkspaceCycles` setting in `pnpm-workspace.yaml` makes every
`pnpm install` fail on a cycle and name it. `pnpm build` runs pnpm's recursive
build, which builds each workspace after its dependencies.

## Storybooks

| App                                 | Shows                                | Local port |
| ----------------------------------- | ------------------------------------ | ---------- |
| [`apps/storybook`](apps/storybook/) | `@pathableai/styles` component pages | 6006       |

The styles Storybook shows the generated component pages, built from
`components/` and `fixtures/`; it has no hand-written stories, and no `Fixtures`
section. Where a component has React examples, its pages show them verbatim
after the HTML, without rendering React. It is deployed to GitHub Pages from `main`.

## Getting started

Requirements: Node.js 24 or 26+ and pnpm 12 (the version is pinned in
`package.json` under `packageManager`). CI jobs that use the shared setup
action run the exact Node.js version in `.node-version`, which version managers such as fnm and nodenv also read.

```bash
pnpm install
pnpm build
```

## Common commands

Run these from the repository root.

| Command                      | What it does                                                                                           |
| ---------------------------- | ------------------------------------------------------------------------------------------------------ |
| `pnpm docs`                  | Build the styles package and start the styles Storybook.                                               |
| `pnpm build`                 | Build every workspace package.                                                                         |
| `pnpm lint`                  | ESLint, stylelint, markdownlint, the token lint and the Prettier check.                                |
| `pnpm format`                | Format the repository with Prettier.                                                                   |
| `pnpm typecheck`             | Type-check `@pathableai/react` and the repository's tooling TypeScript.                                |
| `pnpm test:storybook-styles` | Build, serve and test the styles Storybook.                                                            |
| `pnpm check:agent-guidance`  | Check the packed `@pathableai/react` and `@pathableai/styles` guidance.                                |
| `pnpm test:tooling`          | Test repository tooling such as the Claude Code hook, the docs generator and the styles build scripts. |
| `pnpm changeset`             | Record a change to a published package.                                                                |

## Contributing

- [AGENTS.md](AGENTS.md) routes each kind of change to the document that owns
  its rules, and lists the checks to run before committing. It applies to
  people as well as coding agents.
- [CI checks](docs/engineering/git-workflow.md#ci-checks) lists what CI runs
  and the few checks that stay off.
- Commits follow Conventional Commits and are checked by commitlint.
- Delivery issues record the accepted scope and outcome for new work. Current
  behaviour is documented in `docs/`, component pages, fixtures and package
  READMEs.

## License

Public domain (the Unlicense); see [LICENSE](LICENSE).
