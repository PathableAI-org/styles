# Git workflow: rules for agents

Any agent that drafts a delivery issue, sets a risk tier, branches, opens a
pull request, keeps one up to date or merges one follows this file. The
orchestrate lead reads it through the profile, `.agents/orchestration.yml`.
Paths are from the repository root. The reasons behind these rules are
explained for people in `docs/engineering/git-workflow.md`; read it only when
a person or a task asks.

## Branches and commits

- Branch from the latest `origin/main`, one branch per pull request.
- Name a branch `<type>/<short-slug>`, where `<type>` is the Conventional
  Commit type (for example `fix/modal-escape`). A branch name your harness
  assigns, such as `claude/<slug>`, is also fine.
- Never push to `main`. Never rewrite history on someone else's branch. Never
  rebase or force-push a pull request branch.
- Write Conventional Commits. Never bypass commitlint, lint-staged or the
  Husky hooks. Keep commits small; commit per workspace package where that
  makes sense.

## How a consumer need becomes a release

1. A consumer files an issue here for something the released packages cannot
   do. A maintainer runs `/to-spec` on it; the spec states the outcome, links
   the consumer's issue or pull request and proposes a [risk tier](#risk-tiers).
   Open delivery issues are the backlog; an organization-level GitHub Project
   orders them.
2. The change lands [source-first](#source-first).
3. A pull request that changes anything a published package ships carries a
   changeset, written with the `changeset` skill.
4. On `main`, `.github/workflows/publish.yml` opens or updates the
   `ci: version packages` pull request. A person merges it and approves the
   `npm` environment deployment; the publish job runs the accessibility claims
   check first and publishes nothing when it fails.
5. Renovate in the consuming repository opens the version bump.

A consumer need is done when a published version contains it, not when its
pull request merges. The issue's Completion evidence section names the
release and the stories or checks that prove the behaviour.

## Source-first

New visual behaviour, classes, tokens and assets land in `packages/styles`
first. Change `packages/react` only when the issue explicitly puts React in
scope; even then an adapter change begins from the existing styles contract,
and only a change that adds React ergonomics over that contract may land in
`packages/react` alone.

## Pull requests

- Open one pull request per independently reviewable change. When the
  accepted work is too large for one, stop and propose separately releasable
  delivery issues, each linking the others and owning its own tier, scope,
  claims and evidence. Never create a specification stack in the repository.
- Use `.github/pull_request_template.md`.
- Make the title a Conventional Commit subject that says what changed for a
  reader of `git log`; it becomes the squash commit subject.
- Write cross-repository references as full issue or pull request URLs, never
  `owner/repo#123`.
- Write `Closes <url-or-#n>` only when merging the pull request satisfies the
  issue; otherwise `Contributes to <url-or-#n>`. A consumer need is done only
  when a published version contains it, so its pull request normally says
  `Contributes to`; close the issue by hand once the release is published, and
  link the release. Comment on the consumer's issue with the styles issue URL,
  and later with the released version.

### Decisions for the reviewer

The first section of every pull request body:

- Three to five bullets, each labelled **Tradeoff**, **Contract change**,
  **Accepted limitation**, **Beyond scope**, **Evidence substitution** or
  **Outstanding manual check**.
- Repeat here every limitation, workaround, check that was not run or did not
  pass, and pending manual check named anywhere else in the body.
- With nothing to decide, write
  `None: stays inside the stated contract, with no limitations.`

Name in the Evidence or Validation section every check that did not run.

## Risk tiers

Every delivery issue and every pull request has one tier: **High**,
**Standard** or **Light**. When it is unclear whether a trigger matches, use
the higher tier.

### Triggers

Work is **High** when any of these holds:

| Trigger                                                                                                                                                                       | Where to check                                                                                                                                                                                                                                                                                                                                                                          |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Removes or renames a published token or CSS custom property, or changes what one means                                                                                        | `packages/styles/src/_*.scss`, `packages/styles/src/theme-default.scss`; the `pnpm lint:tokens` output                                                                                                                                                                                                                                                                                  |
| Removes or renames a `.pathable-*` component, element, modifier or utility class, or a JavaScript helper                                                                      | `packages/styles/src/pathable-component-wrappers/`, `packages/styles/src/_utilities*.scss`                                                                                                                                                                                                                                                                                              |
| Removes or renames a React export, or removes, renames or narrows a public prop or its type                                                                                   | `packages/react/src/index.ts` and the components it re-exports; the generated declarations checked by `check:types`                                                                                                                                                                                                                                                                     |
| Changes package entry points                                                                                                                                                  | `exports`, `files`, `main`, `module` or `types` in `packages/styles/package.json` or `packages/react/package.json`                                                                                                                                                                                                                                                                      |
| Adds or removes a runtime or peer dependency, changes its range to a new major, or narrows a peer range                                                                       | `dependencies` or `peerDependencies` in `packages/styles/package.json` or `packages/react/package.json`                                                                                                                                                                                                                                                                                 |
| Changes keyboard, focus or ARIA behaviour of an interactive component (focus trapping, Escape handling, roving focus, `aria-*` state, `inert`)                                | Component source in `packages/react/src/components/`, and the interaction stories that cover it                                                                                                                                                                                                                                                                                         |
| Changes a package's consumer agent guidance contract: removes or reverses advice, or changes required imports, entry points, theming or server/client boundaries it describes | Source pages in `components/` that build `packages/styles/components/`, including `components/entry-point.md`, the source of the styles guidance entry point `packages/styles/components/SKILL.md` (built, not committed), or the React guidance sources `components/react/` and the React examples in `fixtures/`, which build `packages/react/agent-guidance/` (built, not committed) |
| Needs a major changeset                                                                                                                                                       | The `.changeset/*.md` file in the pull request                                                                                                                                                                                                                                                                                                                                          |

Otherwise, work is **Standard** when it changes the public contract additively
or changes what a consumer sees:

- a new component, element, variant, modifier, prop, token, utility, export or
  JavaScript helper;
- a visible change to existing rendering, such as a token value, spacing,
  typography or layout change in an existing class;
- additive consumer agent guidance for new public API.

Otherwise, work is **Light**: documentation, tests, stories for existing
behaviour, repository tooling, CI, dependency updates (including
lockfile-only updates and minor or patch range bumps of runtime
dependencies), and refactors or fixes that stay inside an existing contract
with no consumer-visible change (same exports and declarations and no visible
rendering change). A dependency update that changes rendering is Standard.

### Tiers and changesets

The changeset bump sets a minimum tier; a trigger can raise it. A High trigger
does not by itself mean `major`. Changeset rules are in the `changeset` skill.

| Changeset in the pull request                               | Minimum tier |
| ----------------------------------------------------------- | ------------ |
| `major`                                                     | High         |
| `minor` marked `**Breaking change**` (packages below 1.0.0) | High         |
| `minor`                                                     | Standard     |
| `patch` with a consumer-visible change                      | Standard     |
| `patch` with no consumer-visible change                     | Light        |
| None (nothing a consumer installs changed)                  | Light        |

### Recording and changing a tier

- The delivery issue's **Risk tier** section names the tier and every trigger
  that matched, or the condition that makes the work Standard or Light. When
  you draft an issue, propose the tier; the maintainer sets it.
- The pull request's **Tier** section states its tier and triggers.
- Each delivery issue and each pull request carries exactly one label:
  `risk:high`, `risk:standard` or `risk:light`. Change the label in the same
  step as the tier.
- Each `bug` issue carries exactly one package label, `package:styles` or
  `package:react`. File a bug in both packages as two linked issues. A bug in
  neither package, such as repository tooling, carries neither.
- You may raise a tier at any point by recording the trigger that matched.
  Work already approved stays approved; add the evidence the higher tier
  needs. Never lower a tier: only the
  maintainer does, with the reason in the issue or pull request.

## Process by tier

| Work                | Required path                                                                                                                                                      |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| High, new behaviour | The maintainer accepts the delivery issue's outcome, scope, contract impact, numbered claims and implementation approach before work starts; then one pull request |
| High, fix           | One pull request that names its triggers and numbers its claims in the Evidence table                                                                              |
| Standard, Light     | One pull request                                                                                                                                                   |

Every tier runs the local code review and scope review, and a visual review
when the classifier requires one, until clean, before the first push. High
work adds the verifier. Merging follows [Merge timing](#merge-timing); High
always needs a person.

### Visual-only styles work

Work is visual-only when every changed path is in `packages/styles` (SCSS,
tokens, fonts, icons and other assets), its styles stories, or
`apps/storybook`, and it changes no behaviour: no JavaScript helper, no
keyboard, focus or ARIA behaviour, no play function asserting new behaviour,
and no React source or API.

- Visual-only work always gets a visual review, at every tier, whatever the
  capture's verdict.
- High visual-only work (for example renaming or removing a token or class)
  adds numbered claims and the verifier, and migration notes in the
  changeset.
- A change that adds React API for the new appearance, or any behaviour, is
  not visual-only. When the visual part can land on its own, split it out
  first.

### Evidence by tier

Each tier needs this evidence, in addition to the checks `AGENTS.md` "Before
committing" routes for the changed paths:

- **Light.** The applicable checks pass. For a refactor or fix inside
  published source, say why there is no consumer-visible change (for example
  the declarations and compiled CSS are unchanged).
- **Standard.** Everything for Light, plus:
  - a deterministic, named story for each new or changed state, in the styles
    Storybook;
  - `pnpm test:storybook-styles`;
  - screenshots or story links in the pull request for each rendering
    change;
  - for `packages/react`: `pnpm --filter @pathableai/react test:unit`,
    `pnpm build`, `pnpm --filter @pathableai/react check:package` and
    `pnpm --filter @pathableai/react check:types`;
  - `pnpm check:agent-guidance`, after both builds, when public API changed,
    with the guidance sources in `components/` and `fixtures/` updated;
  - a changeset.
- **High.** Everything for Standard, plus:
  - interaction stories that exercise the changed keyboard, focus and ARIA
    behaviour with accessible queries, for every affected component;
  - `pnpm --filter @pathableai/fixtures check:react-server` when entry
    points, dependencies or server/client boundaries change;
  - a package-content check (`pnpm pack --dry-run`, or the `check:package`
    and `check:types` scripts) when entry points or files change;
  - migration notes in the changeset for any removal or rename;
  - numbered claims, each with its result and evidence, in the Evidence
    table. For new behaviour, the claim IDs and observations match the
    accepted delivery issue. Claims and channels are in
    `.agents/verification-harness.md`.

## Merge timing

### Routine or needs a person

A pull request needs a person when any of these is true; otherwise it is
routine. When unsure, it needs a person. Record which it is, and the item
that matched, under Tier in the pull request body.

1. Its tier is High, including a `major` changeset or a `minor` one marked
   `**Breaking change**`.
2. It changes a [guardrail path](#guardrail-paths), or it changes how a check
   runs or what it accepts: a `check*`, `lint*` or `test*` script in any
   `package.json`, or a script, harness or configuration such a script runs
   other than the tests themselves, such as
   `scripts/check-agent-guidance.mjs`,
   `packages/styles/scripts/lint-tokens.mjs`,
   `packages/styles/scripts/check-component-pages.mjs`,
   `packages/styles/scripts/check-packed-css.mjs`,
   `fixtures/harness/axe.mjs`, the Storybook `test-runner.js` files or
   `packages/react/vitest.config.ts`.
3. It adds, removes or renames a package entry point: an `exports` path, a
   `bin`, or a published file or directory in a package's `package.json`.
4. It adds or changes a rule or convention that every component, component
   page or fixture follows, such as in `GLOSSARY.md`,
   `packages/styles/BRAND_RULES.md`, `components/README.md` or
   `fixtures/README.md`.
5. It carries a design or product decision the delivery issue did not already
   accept: its Decisions for the reviewer lists a `Contract change`, or a
   `Tradeoff` that chooses between designs.
6. A review escalated something, or the lead reached a stop point
   (`.agents/orchestration.md#stop-points`), for this change, whatever the
   person's answer was.
7. It is a release pull request (`ci: version packages`), or it has the `hold`
   label, or a person asked for it to wait.

### Merging

- The repository squash-merges, with the pull request title as the commit
  subject.
- Merge your own **routine** pull request only when, for the head you merge,
  every local review round is clean with no escalation open, every CI check
  has completed and passed (none pending, skipped for a failure or
  cancelled), and there is no `hold` label. Then tell the person its URL and
  that it merged.
- Merge a pull request that **needs a person** only after a person has
  approved it and asked you to merge, and only while that approval still
  covers the head you merge
  ([Approval and review across merges of `main`](#approval-and-review-across-merges-of-main)).
  Passing checks and bot comments are not approval.
- Merge with exactly
  `gh api -X PUT repos/PathableAI-org/styles/pulls/<number>/merge -f merge_method=squash -f sha=<head SHA>`,
  with the 40-character head SHA, as the whole command. A hook denies any
  other command that rule could match, and any MCP merge call that is not a
  squash merge in this repository. The MCP `merge_pull_request` tool is
  allowed but cannot pin the head, so do not use it.
- When `main` requires a merge queue, GitHub rejects that merge with
  "Changes must be made through the merge queue". Then enqueue with exactly
  `gh api -X PUT repos/PathableAI-org/styles/pulls/<number>/merge-async -f merge_action=merge_queue`
  as the whole command, under the same rules for when you may merge. Send no
  `merge_method`, `commit_title` or `commit_message`: GitHub rejects them in a
  queue request, and the hook denies any other form. It returns 202 and a
  request `uuid`, 200 if the pull request is already queued or merged, and 409
  while an earlier request is pending. Poll
  `gh api repos/PathableAI-org/styles/pulls/<number>/merge-async/<uuid>`
  until the state is `enqueued`, `merged` or `failed`; `pending` is not final.
  `enqueued` is final for the request but does not mean merged: then watch
  `gh api repos/PathableAI-org/styles/pulls/<number> --jq .merged` until the
  pull request merges or leaves the queue. Say it merged only once it has;
  report a `failed` request, or a pull request the queue dropped, instead.
- `merge-async` takes no head SHA, so it cannot pin the head a person approved
  the way the pinned form's `sha` does. Immediately before the request,
  re-read the pull request's head on GitHub and check it equals the SHA the
  approval or your review covers. The queue then builds a merge group and
  reruns the required checks, and a head change after enqueueing drops the
  pull request from the queue. The few seconds between that check and the
  request remain open. Approval still never covers a non-trivial change to
  the head.
- Never merge with failing or pending CI, never enable auto-merge and never
  merge a release pull request or mark one ready. Merging
  `ci: version packages` publishes to npm, so only a person merges it.
- Check for the `hold` label before merging.

## Guardrail paths

A pull request that changes any of these needs a person, whatever its tier.
The list in code is `guardrailPaths` in `scripts/guardrail-paths.mjs`, which
`.github/CODEOWNERS` mirrors:

- `.claude/`, `scripts/claude/` and `.agents/`
- the ESLint, stylelint, markdownlint, Prettier, lint-staged, Husky and
  commitlint configuration, `scripts/accessibility-exceptions.mjs` and any
  `tsconfig*.json`
- `.github/`, `renovate.json5` and `.changeset/config.json`
- `scripts/guardrail-write.mjs` and `scripts/guardrail-paths.mjs`
- the root `package.json`
- every `AGENTS.md` and `CLAUDE.md`, and `docs/engineering/`

## Keeping up to date

Update your pull request from `main` only when it is next in the merge queue
(`.agents/orchestration.md#lead-sessions-in-the-merge-queue`), or, when no
orchestrator is coordinating it, whenever `main` moves until it merges:

- Merge `origin/main` into the branch locally and run the checks through a
  checker. Never use `update_pull_request_branch` or GitHub's "Update branch"
  button. Never rebase or force-push.
- Whether the earlier approval and review still cover the new head is the
  check below.

### Approval and review across merges of `main`

A person's approval (an approving review on the pull request, or their own
answer relayed word for word by an orchestrating session) and the last clean
local code review both still cover a later head when:

1. every commit after the approved or reviewed one is a merge of
   `origin/main`, with no non-merge commit of the branch's own since:
   `git rev-list --first-parent --no-merges <approved SHA>..<head>` prints
   nothing, and each merge's second parent is an `origin/main` commit; and
2. every conflict in those merges was trivial.

A conflict is trivial when its resolution is not about either change's
intent, for example ordering two paragraphs added at the same place in a
README. The session that merged `main` judges this and names each trivial
conflict and its resolution in its report to the orchestrating session or the
person, not on the pull request.

Any other conflict resolution needs a review round on the resolution alone,
pushed only when it is clean, and then a new approval. A non-merge commit
after the approval goes through a review round as usual and needs a new
approval. A verification result covers one SHA only, so High work that
merges `main` in needs a new verification round whatever its conflicts.

## Corrections

Change the current owner of the decision:

| Discovery                                         | Owner                                                     |
| ------------------------------------------------- | --------------------------------------------------------- |
| Algorithm, private implementation or story layout | The implementation pull request                           |
| Public contract or verification claim             | The delivery issue; update it before continuing           |
| Scope of the delivery issue                       | The maintainer. Stop the affected work and ask for review |

Update the delivery issue when an accepted contract, claim or scope changes,
record the decision, and rerun the affected checks and reviews. Never hide a
product decision only in an implementation diff. A merge renews no approval
or evidence: outside what
[Approval and review across merges of `main`](#approval-and-review-across-merges-of-main)
lets stand, repeat the affected
reviews and verification, and report which decisions changed, which public
contracts are affected and which evidence was repeated.

## Working without GraphQL

Cloud sessions reach GitHub's REST API but not GraphQL, so `gh pr` and
`gh issue` fail there with HTTP 403. Do not retry them or ask for a network
change; use these for the rest of the session:

| Step with GraphQL                | Replacement                                                                |
| -------------------------------- | -------------------------------------------------------------------------- |
| `gh pr view`                     | `gh api repos/{owner}/{repo}/pulls/N`, or the MCP tool `pull_request_read` |
| `gh pr create`                   | The MCP tool `create_pull_request` with `draft: false`                     |
| `gh pr edit`                     | The MCP tool `update_pull_request` (`title`, `body`, `base`)               |
| `gh issue view`, `gh issue list` | `gh api repos/{owner}/{repo}/issues/N`, or the MCP tool `issue_read`       |
| `gh pr merge`                    | The `gh api` merge form in [Merging](#merging)                             |
