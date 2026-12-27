# Agent Instructions

This repository is the PathAble design system. Current delivery work centers
on the `@pathableai/styles` CSS package, its human product documentation and
the consumer agent guidance that ships with it and is being completed. The
`@pathableai/react` package is not retained but deferred (see
[`GLOSSARY.md`](GLOSSARY.md)): a delivery changes its public API or consumer
guidance only when its issue puts one in scope. See [README.md](README.md) for setup and
commands.

This file is a routing table. Read the owning document for the task in front of
you, and only when it is relevant; do not load every document up front. When an
owning document and this file disagree, the owning document wins for its topic.

Every nested `AGENTS.md` has a `CLAUDE.md` beside it that only imports it
(`@AGENTS.md`), so Claude Code loads the same guidance. Add both together.

## Current refactor: three `@pathableai/styles` deliverables

The active refactor produces three things:

1. **Human product documentation** in the styles Storybook published at
   `https://pathableai-org.github.io/styles/`.
2. **Compiled CSS** in the `@pathableai/styles` npm package: a thin,
   PathAble-branded wrapper around the static portion of USWDS.
3. **Consumer agent guidance** in that same npm package, so its prose and
   examples match the installed CSS version.

Do not call both kinds of agent documentation "agent-facing docs."
**Contributor agent guidance** is the repository-local `AGENTS.md`, engineering
documentation, skills and role instructions used to change this repository.
**Consumer agent guidance** is auditable Markdown for agents using the
installed package.

The component pages in `components/pages/` are the shared product
specifications and the HTML in `fixtures/` is the canonical example markup. The fixtures feed the
human documentation, the installed component pages and the accessibility and
CSS-contract checks. A difference between those sources and an in-scope static
component's CSS is a defect in the CSS; never change the page or fixture back
to match legacy SCSS.

The current catalog is limited to components whose defining behavior needs no
design-system JavaScript, and `@pathableai/styles` ships no JavaScript.
Styling belongs to the styles classes; behaviour is implemented and verified
separately in each package, as the page's per-package
[`implementations`](components/README.md#component-pages-and-their-implementations)
say. This applies to `@pathableai/react` as to every package. Change the `packages/react/` public API or its consumer guidance only when the
task explicitly puts one in scope, and do not use React's current behavior to
redefine the styles target. A shared-source change may still require a
mechanical generated React-guidance update or an existing check to pass; that
does not make React behavior part of the change.

## Where the rules live

| When you are…                                                                                                                    | Read                                                                                                                                                                                                                                                                    |
| -------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Making an architectural or packaging decision                                                                                    | [`GLOSSARY.md`](GLOSSARY.md) and the owning package documentation                                                                                                                                                                                                       |
| Making a release or quality-gate decision                                                                                        | [`.agents/git-workflow.md`](.agents/git-workflow.md), [`changeset` skill](.agents/skills/changeset/), and [`docs/testing/README.md`](docs/testing/README.md)                                                                                                            |
| Deciding why a change belongs here, who it serves, or how a consumer need becomes a release                                      | [`.agents/git-workflow.md`](.agents/git-workflow.md)                                                                                                                                                                                                                    |
| Defining, naming or using a design-system term                                                                                   | [`GLOSSARY.md`](GLOSSARY.md), the `pathable-engineering` `domain-modeling` skill and [`.agents/planning.md`](.agents/planning.md)                                                                                                                                       |
| Choosing a risk tier, branching, opening or merging a pull request                                                               | [`.agents/git-workflow.md`](.agents/git-workflow.md)                                                                                                                                                                                                                    |
| Stopped by a hook, permission prompt or denied command, or merging or enqueueing a pull request                                  | [`.agents/guardrails.md`](.agents/guardrails.md) and [Merge timing](.agents/git-workflow.md#merge-timing)                                                                                                                                                               |
| Leading a delivery issue through implementation and its review and verification subagents, or choosing a role's model and effort | [`.agents/orchestration.md`](.agents/orchestration.md), the `orchestrate` skill and its profile [`.agents/orchestration.yml`](.agents/orchestration.yml)                                                                                                                |
| Updating the pinned `pathable` plugin marketplace, or checking which `pathable-engineering` version this guidance is for         | [Plugin version](.agents/orchestration.md#plugin-version)                                                                                                                                                                                                               |
| Delivering an epic's child issues within a session budget, each in its own cloud session, and auditing it against the epic       | the `pathable-engineering` `orchestrate-epic` skill (`/pathable-engineering:orchestrate-epic`), with the profile [`.agents/orchestration.yml`](.agents/orchestration.yml)                                                                                               |
| Delivering a milestone's top-level issues within a session budget, each in its own cloud session, and reviewing the milestone    | the `pathable-engineering` `orchestrate-milestone` skill (`/pathable-engineering:orchestrate-milestone`), with the profile [`.agents/orchestration.yml`](.agents/orchestration.yml)                                                                                     |
| Defining High-risk claims or verifying them as the `verifier` subagent                                                           | [`.agents/verification-harness.md`](.agents/verification-harness.md) and the verifier addendum [`.agents/roles/verifier.md`](.agents/roles/verifier.md)                                                                                                                 |
| Playing a core `orchestrate` role (implementer, checker, code reviewer, scope reviewer, verifier)                                | the `pathable-engineering` role skills and the role's addendum in [`.agents/roles/`](.agents/roles/), as the profile [`.agents/orchestration.yml`](.agents/orchestration.yml) names it                                                                                  |
| Reviewing what local commits render as the `visual-reviewer` subagent                                                            | [`.agents/skills/visual-reviewer/SKILL.md`](.agents/skills/visual-reviewer/SKILL.md), the `visual-reviewer` skill                                                                                                                                                       |
| Running a drift review of one area of the design system                                                                          | the `pathable-engineering` `drift-review` skill and [`.agents/drift-review.md`](.agents/drift-review.md)                                                                                                                                                                |
| Filing a delivery issue or writing a pull request body                                                                           | the `pathable-engineering` `to-epic` skill (and `to-tickets` for an epic needing more than one pull request) with the Issues section of [`.agents/planning.md`](.agents/planning.md#issues), and [`.github/pull_request_template.md`](.github/pull_request_template.md) |
| Planning a change or stress-testing a plan by interview, before `/pathable-engineering:to-epic`                                  | the `pathable-engineering` `grill-me` skill with [`.agents/planning.md`](.agents/planning.md), then `/pathable-engineering:to-epic` (and `grill-with-docs` when terms or decisions need recording in their owning documents)                                            |
| Turning a grilled milestone plan into a milestone description and draft epics                                                    | the `pathable-engineering` `to-milestone` skill, after grilling with the milestone tree in [`.agents/planning.md`](.agents/planning.md#milestone)                                                                                                                       |
| Taking a milestone's draft epics to epics one at a time, each in its own cloud session, and reviewing the epics for consistency  | the `pathable-engineering` `epic-milestone` skill (`/pathable-engineering:epic-milestone`)                                                                                                                                                                              |
| Filing a confirmed defect                                                                                                        | [`.github/ISSUE_TEMPLATE/bug.md`](.github/ISSUE_TEMPLATE/bug.md) and [Defects found along the way](.agents/orchestration.md#defects-found-along-the-way)                                                                                                                |
| Editing tokens, SCSS, CSS, component classes, utilities or brand-facing UI                                                       | [`packages/styles/AGENTS.md`](packages/styles/AGENTS.md) and [`packages/styles/BRAND_RULES.md`](packages/styles/BRAND_RULES.md)                                                                                                                                         |
| Declaring or checking a component's accessibility claims                                                                         | [`docs/testing/accessibility-claims.md`](docs/testing/accessibility-claims.md)                                                                                                                                                                                          |
| Writing or changing HTML fixtures in `fixtures/`                                                                                 | [`fixtures/README.md`](fixtures/README.md)                                                                                                                                                                                                                              |
| Changing the fixtures workspace or code that reads fixtures                                                                      | [`fixtures/AGENTS.md`](fixtures/AGENTS.md)                                                                                                                                                                                                                              |
| Writing or changing component pages in `components/`, or the docs built from them                                                | [`components/README.md`](components/README.md)                                                                                                                                                                                                                          |
| Changing the behaviour harness, its step registry or the feature-file rules                                                      | [`packages/behaviour-harness/README.md`](packages/behaviour-harness/README.md) and [`packages/behaviour-harness/AGENTS.md`](packages/behaviour-harness/AGENTS.md)                                                                                                       |
| Changing the harness checks, their exports or how they read fixtures and compiled CSS                                            | [`harness/README.md`](harness/README.md) and [`harness/AGENTS.md`](harness/AGENTS.md)                                                                                                                                                                                   |
| Changing the component pages workspace or code that reads its pages                                                              | [`components/AGENTS.md`](components/AGENTS.md)                                                                                                                                                                                                                          |
| Writing, reviewing or testing Effect code, in the repository tooling or the Effect UI package                                    | [`.agents/effect.md`](.agents/effect.md) and the `effect` plugin's `effect-lookup` (first), `effect-v4`, `effect-schema` and `effect-testing` skills, which agents other than Claude Code read in [its source][effect-plugin] in the agent-plugins marketplace          |
| Writing or changing comments or JSDoc in a `.ts`, `.tsx` or `.mjs` file, or checking whether a diff made one false               | the `pathable-engineering` `code-comments` skill to write them and `comment-drift` skill to check a diff                                                                                                                                                                |
| Importing from another workspace, or adding a workspace                                                                          | [Workspaces](README.md#workspaces) in the root README                                                                                                                                                                                                                   |
| Changing `@pathableai/react` components or their public API                                                                      | [`packages/react/README.md`](packages/react/README.md)                                                                                                                                                                                                                  |
| Using `@pathableai/react` as a consumer, or checking what its consumer guidance says                                             | [`components/README.md`](components/README.md): the guidance is generated at build time from `components/` and `fixtures/` into `packages/react/agent-guidance/`, not committed                                                                                         |
| Adding or changing component tests, behavior contracts or parity checks                                                          | [`docs/testing/README.md`](docs/testing/README.md)                                                                                                                                                                                                                      |
| Planning how a change is verified, or writing or reviewing tests and evidence                                                    | the `plan-verification` and `review-evidence` skills (`pathable-engineering` plugin), with channels in [`.agents/verification-harness.md`](.agents/verification-harness.md)                                                                                             |
| Changing anything shipped in `@pathableai/styles` or `@pathableai/react`, or writing or reviewing a changeset                    | the [`changeset` skill](.agents/skills/changeset/)                                                                                                                                                                                                                      |

[effect-plugin]: https://github.com/PathableAI-org/agent-plugins/tree/fb08728d9245ec36add26d4db5fbd93efd99cbd4/plugins/effect

## Where current behaviour is documented

- Current behaviour and rules belong in `docs/`, the package READMEs and the
  package `AGENTS.md`/guidance files listed above. Rules for contributor agents
  are stated in `.agents/` and the skills; `docs/engineering/` explains them
  for people. When behaviour changes,
  update its current owner as part of the change.
- Delivery issues and pull requests record the accepted scope, decisions and
  evidence for one change. They are history, not a second current source.

## No workspace dependency cycles

The workspace dependency graph has no cycle, and no workspace other than the
root may depend on `@pathableai/harness`. pnpm's `disallowWorkspaceCycles`
setting in `pnpm-workspace.yaml` enforces the first rule: any install that
adds a cycle fails and names it. Never break a cycle by loosening that setting;
remove the dependency instead. [Workspaces](README.md#workspaces) gives the
rules for importing from another workspace.

## No check suppressions

Agents must never disable or suppress a lint, format or type check. That
includes, but is not limited to:

- `eslint-disable` and `eslint-disable-next-line` comments
- `stylelint-disable` and `stylelint-disable-next-line` comments
- `prettier-ignore` comments
- `markdownlint-disable` comments
- `@ts-ignore`, `@ts-expect-error` and `@ts-nocheck` directives
- `@effect-diagnostics` and `@effect-diagnostics-next-line` comments
- any other comment, directive, ignore-file entry or configuration change
  whose purpose is to silence a check rather than satisfy it

When a check fails, fix the root cause by changing the code so it satisfies the
rule. Only a human may decide that a rule is wrong, too broad, or should be
suppressed in a specific place. If you think that is the case, stop and ask;
do not loosen `eslint.config.js`, stylelint, markdownlint, Prettier,
lint-staged, commitlint, Husky, TypeScript or accessibility-exception
configuration to get a green run.

## Enforced agent guardrails

Claude Code enforces some of these rules through the hooks and permission
rules in [`.claude/settings.json`](.claude/settings.json).
[`.agents/guardrails.md`](.agents/guardrails.md) says what each one checks,
what it lets through and what to do when one stops you. In short:

- A hook blocks edits that newly add a suppression comment. Fix the
  underlying problem or ask a human.
- Editing check configuration asks a person first, and so does a shell
  command whose text names a
  [guardrail path](.agents/git-workflow.md#guardrail-paths) and writes. A
  hook also checks after every shell command; if it says the command changed
  a guardrail file it was not asked about, leave the files as they are and
  ask a human.
- Force pushes, `--no-verify`, `HUSKY=0`, `git reset --hard`, `git clean -f`,
  environment dumps, `.env` reads and publishing commands are denied.
- `main` requires GitHub's merge queue. Add a pull request to it with the
  exact `merge-async` request; the pinned squash merge is only the fallback
  when `main` has no queue. [Merging](.agents/git-workflow.md#merging) gives
  both forms, and a hook denies any other. Merge or enqueue only once
  [Merge timing](.agents/git-workflow.md#merge-timing) says the pull request
  is ready. Never enable auto-merge, never merge a release pull request and
  never merge with failing or pending CI.

Other agents (Codex, OpenCode, Cursor) are not covered by these settings, but
the rules apply to them all the same.

## Before committing

Run the checks that cover what you changed, from the repository root:

| Check                                         | When                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm lint`                                   | Always. Runs ESLint, stylelint, markdownlint, the token lint and the Prettier check.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `node scripts/test-changes.mjs --base <base>` | Always, on a branch, with its base commit. The tamper flag: exit 1 lists every deleted, skipped or loosened test, changed snapshot or fixture, test-only branch in source and new runtime dependency to answer, never a failure; the orchestrate Check request says which the lead decides, or asks. Answers go on the `Test changes:` line. The checker runs it from its `tamper` field.                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `pnpm typecheck`                              | Any TypeScript change in `packages/react`, `packages/tooling`, `tsconfig.tooling.json`, `vitest.config.ts` or root `scripts/**/*.ts`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `pnpm build`                                  | Any change to package source, build scripts or package entry points.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `pnpm test:storybook-styles`                  | Changes to `packages/styles`, its stories or `packages/storybook-contracts`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `pnpm --filter @pathableai/react test:unit`   | Changes to `packages/react` source.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `pnpm check:agent-guidance`                   | Changes to `packages/react`, `packages/styles`, `components/`, `fixtures/`, `scripts/component-docs/` or `scripts/check-agent-guidance*`. It checks the guidance in the packed `@pathableai/react` and `@pathableai/styles`, after both builds.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `pnpm check:react-inventory`                  | Changes to `packages/react/src/`, `packages/react/README.md`, `components/` or `scripts/react-inventory.mjs`. It fails when the generated React component inventory in the React README is stale; `pnpm inventory:react` regenerates it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `pnpm test:tooling`                           | Changes to `scripts/claude/`, `scripts/tests/`, root `scripts/**/*.ts`, `vitest.config.ts`, `tsconfig.tooling.json`, `packages/tooling/`, `packages/behaviour-harness/`, `eslint.config.js`, `packages/react/tsconfig.strict.json` or the scripts they test, such as `packages/styles/scripts/lint-tokens.mjs`. Also runs the Vitest, docs generator, behaviour harness and the styles build scripts' tests.                                                                                                                                                                                                                                                                                                                                                                                                            |
| The fixture data checks                       | Changes to `fixtures/` or `pnpm-lock.yaml`: `pnpm --filter @pathableai/fixtures check` and `test`. They need no build ([Fixture checks](docs/testing/fixtures.md)).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| The harness checks                            | Changes to `harness/`, `fixtures/`, `packages/styles/src/**/*.scss`, `components/*.md`, `components/pages/*.md` or `pnpm-lock.yaml`: `pnpm --filter @pathableai/harness check` and `test` (which leaves the claims tests to `test:claims`), after the styles and React builds ([Fixture checks](docs/testing/fixtures.md), [harness README](harness/README.md)).                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Accessibility claims check                    | Changes to `components/*.md`, `components/pages/*.md`, `fixtures/`, `packages/styles/src/**` or `harness/`: `pnpm --filter @pathableai/harness check:claims:sharded --base origin/main` and `test:claims`, after the styles build ([claims](docs/testing/accessibility-claims.md), [harness README](harness/README.md)).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Component pages workspace tests               | Changes to `components/` (its reader, `index.mjs`, `package.json` or `tests/`): `pnpm --filter @pathableai/component-pages test`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Component pages check                         | Changes to `components/`: `pnpm --filter @pathableai/component-pages check`. It runs the page-only rules and needs no build.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Component page checks                         | Changes to `components/`, `fixtures/` or `scripts/component-docs/`: `pnpm --filter @pathableai/styles test:component-pages` and `check:component-pages`, after `pnpm --filter @pathableai/styles build`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| React behaviour walks                         | Changes to a path in the `conformance` filter of `.github/workflows/ci-full.yml`, which decides when CI runs them: `packages/behaviour-harness/`, `packages/behaviour-specification/`, `packages/react/`, `packages/styles/`, `packages/storybook-contracts/`, `apps/storybook/`, `scripts/component-docs/`, `components/`, `fixtures/`, `patches/`, `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `.node-version`, `.github/actions/setup/`, `.github/actions/conformance-time/` or `.github/workflows/ci-full.yml`: `pnpm --filter @pathableai/behaviour-harness test:browser:react --fully-parallel --workers=4`, after `pnpm --filter @pathableai/styles build` and `pnpm --filter @pathable/storybook build` ([behaviour specifications](docs/testing/behaviour-specifications.md#running-the-checks)). |
| `pnpm changeset`                              | Changes to anything a published package ships: code, consumer agent guidance or documentation ([`changeset` skill](.agents/skills/changeset/)).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |

Commit messages follow Conventional Commits; commitlint and lint-staged run in
the Husky hooks. Do not bypass them.
