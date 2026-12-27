# Git workflow: rules for agents

Any agent that drafts a delivery issue, sets a risk tier, branches, opens a
pull request, approves one, updates one from `main` or enqueues one follows
this file. The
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
   do. A maintainer runs `/pathable-engineering:to-epic` on it; the epic states the outcome, links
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
- A child issue's pull request (an issue whose parent is an epic) says
  `Closes #<n>`, never `Contributes to`.
- For any other issue, including an epic and a consumer need, write
  `Closes <url-or-#n>` only when merging the pull request satisfies the issue;
  otherwise `Contributes to <url-or-#n>`. A consumer need is done only when a
  published version contains it, so its pull request normally says
  `Contributes to`; close the issue by hand once the release is published, and
  link the release. Comment on the consumer's issue with the styles issue URL,
  and later with the released version.
- When the issue has a milestone, set it on the pull request in the request
  right after the one that opens it, before pushing again or reading any
  review or CI result.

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

### Decided without asking

The Evidence section also holds the lead's `Decided without asking` list:
each decision the lead made itself under
[Stop points](orchestration.md#stop-points), with its category, the reason and
how to reverse it, or `Decided without asking: none`. Beside it, the
`Stops for the person` line logs each stop with its category, the person's
answer and whether that answer changed what shipped, or `none`. Decisions for
the reviewer keeps its role for what the reviewer must weigh: a decided item
that is also a tradeoff appears in both, once each.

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
| Changes a [guardrail path](#guardrail-paths)                                                                                                                                  | The changed paths, against `guardrailPaths` in `scripts/guardrail-paths.mjs`                                                                                                                                                                                                                                                                                                            |
| Changes how a check runs or what it accepts: a `check*`, `lint*` or `test*` script in a `package.json`, or what such a script runs other than the tests                       | Scripts, harnesses and configuration such as `scripts/check-agent-guidance.mjs`, `packages/styles/scripts/lint-tokens.mjs`, `packages/styles/scripts/check-component-pages.mjs`, `packages/styles/scripts/check-packed-css.mjs`, `harness/axe.mjs`, the Storybook `test-runner.js` files or `packages/react/vitest.config.ts`                                                           |

One exception: removing or renaming a class defined in the styles internal
folder (`packages/styles/src/internal/`, built to `dist/internal/`) is not
High, because an
[internal implementation](../components/README.md#interactive-pages) is not
part of the package's versioned contract. Promoting a class out of that
folder into the public contract is a deliberate release: it carries a
changeset recording the new public class, and the tier that change earns.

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
- You may raise a tier at any point by recording the trigger that matched;
  it is decided without asking, so list it under
  [Decided without asking](#decided-without-asking). Work already approved
  stays approved; add the evidence the higher tier needs. Never lower a tier:
  only the maintainer does, with the reason in the issue or pull request, so
  lowering one is a stop point.

## Process by tier

| Work                | Required path                                                                                                                                                      |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| High, new behaviour | The maintainer accepts the delivery issue's outcome, scope, contract impact, numbered claims and implementation approach before work starts; then one pull request |
| High, fix           | One pull request that names its triggers and numbers its claims in the Evidence table                                                                              |
| Standard, Light     | One pull request                                                                                                                                                   |

Every tier runs the local code review and scope review, a comment review when
a `.ts`, `.tsx` or `.mjs` file changes, and a visual review when the classifier
requires one, until clean, before the first push. High
work adds the verifier, which may finish after the push and gates the merge
approval. Merging follows [Merge timing](#merge-timing); High
needs a person unless [plan approval](#plan-approval) approves it.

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
committing" routes for the changed paths. Every full check pass runs every
check below that the tier requires. In an orchestrate fix round (a check pass
after a full pass on the branch has passed), a check below runs only when the
paths changed since that full pass route it: by its `AGENTS.md` row when it
has one, otherwise by the condition its item names (such as a change to
`packages/react`, or to entry points, files, dependencies or server/client
boundaries). Otherwise its full-pass result carries forward. Once
`origin/main` has been merged in since that full pass,
[Check pass after a merge](#check-pass-after-a-merge) chooses the checks
instead.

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
  - `pnpm --filter @pathableai/harness check:react-server` when entry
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

A pull request **needs a person** when its tier is High, for any of
the [Triggers](#triggers) (among them changing a guardrail path or a check)
or a `major` changeset or a `minor` one marked `**Breaking change**`, or when
it carries the `oracle-change` label, which the Oracle guard adds to a pull
request that changes an oracle path and behaviour code together. Every
other pull request is **routine**. When unsure whether work is High, it is High. Record
which it is, and the trigger that matched, under Tier in the pull request
body. A High pull request that [plan approval](#plan-approval) approves
needs no person at its head.

A `Contract change` the delivery issue did not already accept, an
escalation the lead cannot settle under a documented rule and every other
stop point go to the person as stop points
(`.agents/orchestration.md#stop-points`). The person's answer settles the
question; it is not a separate merge approval, and it does not make the pull
request need a person. A `Tradeoff` the lead has a recommendation for is
decided and recorded under
[Decided without asking](#decided-without-asking), not asked.

### Approval

Every pull request is approved for the head it enqueues, before it enqueues:

- **Needs a person (High).** When [plan approval](#plan-approval) approves
  the named head, that approval replaces the person's. Otherwise the person
  approves the named head SHA with one of:
  - an approving review by a person on the pull request whose commit is the
    named head SHA (`commit_id` equals it and `state` is `APPROVED`);
  - because agents open pull requests under the person's own account and
    GitHub refuses an approving review from a pull request's author, a
    review, review comment or pull request comment by that author, when the
    author is a person (`user.type` is `User`), whose whole body, trimmed,
    is `approve <head SHA>`, naming the named head with the full SHA or at
    least its first seven characters;
  - the person's own answer approving that head, given in the lead's
    session or relayed word for word by an orchestrating session.

  A review or comment on an older head, or naming another SHA, approves
  nothing, except as
  [Approval and review across merges of `main`](#approval-and-review-across-merges-of-main)
  sets. Passing checks and bot comments are not approval. A decision the
  person reverses is a finding: fix it through the loop and ask again for
  the new head.

  Exactly one session asks, once per head. Under a coordinating session
  that routes the lead's questions for a person, that session asks and the
  lead does not; otherwise the lead asks the person directly. The request
  names the pull request and its head SHA, lists or links the Evidence
  section's `Decided without asking` entries, and asks for an approving
  review on that head, giving the `approve <head SHA>` form for when GitHub
  refuses it, as a review or a comment on the pull request. It states that
  such a review approves enqueueing that head, including those decisions.
  The asking session sends one push notification with it when it can. It
  asks in a session, never on GitHub: no session writes a review, review
  comment or pull request comment, or the `approve <head SHA>` form,
  anywhere on GitHub. Then the lead ends its turn and, when a pull request
  event or its one check-in wakes it, reads the pull request's author,
  reviews, review comments and comments on GitHub itself (with `user.login`,
  `user.type`, `commit_id`, `state` and `body`); no session needs to relay a
  review. No session re-posts an unanswered approval question, reminds the
  person or sends a second notification for the same head, at a check-in or
  otherwise, except for the one reminder a coordinating session sends, as
  "One reminder" in the shared skill's `parallel-delivery.md` says. Ask again
  only for a new head that needs a new approval, and then once.
- **Routine.** The coordinating session approves: the epic session that
  started the lead, or the milestone session for a standalone issue. With no
  coordinating session, the lead approves its own. Before approving, the
  approver confirms all of these, and otherwise does not approve:
  1. the pull request's Tier line is not High;
  2. the lead reports every local review round clean, with no escalation
     open;
  3. every CI check on the named head SHA has completed and passed;
  4. the pull request has no `hold` label, and no person has asked it to
     wait;
  5. the Evidence section has a `Decided without asking` list, or says none,
     and no entry is one of the shared skill's reasons to ask or stop points,
     or a stop point in `.agents/orchestration.md#stop-points`.

  The approver replies `approved <head SHA>`. The lead records
  `Approved by <session> at <SHA>` in the pull request body, then enqueues.
  No GitHub approving review is given: agent sessions act on GitHub as the
  code owner's own account, the pull request's author, so GitHub cannot
  record one from them and enforces none. These rules are the only approval
  gate.

Either approval covers later heads only as
[Approval and review across merges of `main`](#approval-and-review-across-merges-of-main)
sets; otherwise ask again.

### Plan approval

The profile uses the plugin's
[plan-approved merging](https://github.com/PathableAI-org/agent-plugins/blob/fb08728d9245ec36add26d4db5fbd93efd99cbd4/plugins/pathable-engineering/skills/orchestrate/plan-approval.md)
with `plan-approval.mode` set to `on`. A routine (Standard or Light) pull
request keeps the [routine approval](#approval) above, unchanged.

A High pull request is approved by plan approval when the issue it closes, or
the epic it is a sub-issue of, carries the `merge:agent` label and a
`Plan approval:` line, and the plugin's six items hold for its named head.
The approver is the coordinating session, or the lead with none, as for
routine approval. The approver replies `approved <head SHA>`; the lead
records `Approved by <session> at <SHA>` and
`Plan approval: merged by plan approval` in the pull request body, then
enqueues. When any item fails, the lead records
`Plan approval: would self-merge no` with the first failing item, and the
pull request needs the person's approval as [Approval](#approval) sets.

These classes are person-only: a pull request in any of them is never
plan-approved.

- The plugin's
  [person-only classes](https://github.com/PathableAI-org/agent-plugins/blob/fb08728d9245ec36add26d4db5fbd93efd99cbd4/plugins/pathable-engineering/skills/orchestrate/plan-approval.md#person-only-classes),
  among them any change to a [guardrail path](#guardrail-paths), CI, hook or
  permission file, a new runtime dependency, a contract change the issue did
  not accept and a release pull request.
- A change to how a check runs or what it accepts, the last row of
  [Triggers](#triggers).
- A pull request that needs a major changeset.

Plan approval does not lift the Oracle guard
([Guardrail paths](#guardrail-paths)): a pull request
that changes an oracle path and behaviour code together still waits for a
person's `oracle-approved` label. It does not lift the [vetoes](#vetoes)
either.

Only a planning skill adds or removes the `merge:agent` label or an issue's
`Plan approval:` line, when the person approves the plan. Reverting a pull
request merged by plan approval sets the mode back to `shadow` in the same
pull request, as the plugin says.

### Vetoes

No agent merges or enqueues past any of these, whatever approval it holds:

- a release pull request (`ci: version packages`): merging it publishes to
  npm, so only a person merges it, and no agent marks one ready;
- the `hold` label;
- a person asking for the pull request to wait.

### Merging

- The repository squash-merges, with the pull request title as the commit
  subject.
- `main` requires GitHub's merge queue. Its ruleset squash-merges
  all-green merge groups of up to five entries and requires the `CI result`
  check.
- A pull request is **ready** when, for its head, every local review round is
  clean with no escalation open, every CI check has completed and passed (none
  pending, skipped for a failure or cancelled), an [approval](#approval)
  covers that head, and no [veto](#vetoes) applies.
- The session that leads the pull request enqueues it itself, as soon as it
  is ready, with exactly
  `gh api -X PUT repos/PathableAI-org/styles/pulls/<number>/merge-async -f merge_action=merge_queue`
  as the whole command. No session orders merges for another. This command
  runs without a permission prompt: `.claude/settings.json` allows it, and the
  merge-command hook allows exactly this form. Send no `merge_method`,
  `commit_title` or `commit_message`: GitHub rejects them in a queue request,
  and the hook denies any other form, including a shell command that only
  quotes one.
- `merge-async` takes no head SHA, so it cannot pin the approved head.
  Immediately before the request, re-read the pull request's head on GitHub
  and check it equals the SHA the approval covers. The queue then builds a
  merge group and reruns the required checks, and a head change after
  enqueueing drops the pull request from the queue. The few seconds between
  that check and the request remain open. Approval still never covers a
  non-trivial change to the head.
- The request returns 202 and a request `uuid`, 200 if the pull request is
  already queued or merged, and 409 while an earlier request is pending. In
  the same turn, read
  `gh api repos/PathableAI-org/styles/pulls/<number>/merge-async/<uuid>`
  until its state is `enqueued`, `merged` or `failed`; `pending` is not final.
  This takes seconds and is not polling. Report a `failed` request with its
  reason.
- `enqueued` does not mean merged. End the turn with one check-in about 30
  minutes out (`send_later` in cloud sessions). At each check-in, first read
  the latest merge-queue event on the pull request's timeline, then
  `gh api repos/PathableAI-org/styles/pulls/<number> --jq .merged`. Read
  every timeline page, `page=1`, `2` and on until a page holds fewer than
  100 events, and take the last queue event across all of them; a page
  without one says nothing. The first line the command prints is the page's
  event count:

  ```sh
  gh api 'repos/PathableAI-org/styles/issues/<number>/timeline?per_page=100&page=<n>' \
    --jq '"events: \(length)", (.[] | select(.event == "added_to_merge_queue" or .event == "removed_from_merge_queue") | "\(.event) \(.actor.login)")'
  ```

  Then:
  - `merged` is true: the pull request merged. Report "merged".
  - The latest queue event is `removed_from_merge_queue` and `merged` is
    false: the pull request left the queue without merging.
    `removed_from_merge_queue` also appears on a successful merge, so only
    both together count, and read `merged` once more before acting. When the
    event's actor is `github-merge-queue[bot]`, the queue **dropped** it:
    handle it as [Keeping up to date](#keeping-up-to-date) sets. When the
    actor is a person, that person took it out of the queue: treat it as a
    request to wait ([Vetoes](#vetoes)), do not enqueue it again, and report
    "dropped from the queue and not recoverable", with the reason "taken out
    of the queue by <login>", as
    [Keeping up to date](#keeping-up-to-date) sets.
  - The latest queue event is `added_to_merge_queue`: it is still queued.
    Schedule the next check-in, about 30 minutes out.
  - No queue event on any page: report "dropped from the queue and not
    recoverable", with the reason "no merge-queue event found", the same
    way, instead of scheduling another check-in.

  This is the one exception to the shared `orchestrate` skill's "No polling"
  rule (`.agents/orchestration.md#concurrency`): at most one check-in is scheduled
  at a time, and the chain ends when the pull request merges or is reported
  dropped.
- Say it merged only once it has.
- Fallback: only when GitHub reports that `main` does not require a merge
  queue, merge with exactly
  `gh api -X PUT repos/PathableAI-org/styles/pulls/<number>/merge -f merge_method=squash -f sha=<head SHA>`,
  with the 40-character head SHA, as the whole command, under the same rules
  for when a pull request is ready. A hook denies any other command that
  rule could match, and any MCP merge call that is not a squash merge in this
  repository. The MCP `merge_pull_request` tool is allowed but cannot pin the
  head, so do not use it.
- Never merge or enqueue with failing or pending CI and never enable
  auto-merge. Check for the `hold` label immediately before enqueueing.

## Guardrail paths

Changing any of these makes work High ([Triggers](#triggers)), so the pull
request needs a person. The list in code is `guardrailPaths` in
`scripts/guardrail-paths.mjs`, which `.github/CODEOWNERS` mirrors. A change
to the list changes `.github/CODEOWNERS` in the same pull request, so that
its entries record the owner of every guardrail path. GitHub does not enforce
review from them, because required code-owner review is off:

- `.claude/`, `scripts/claude/` and `.agents/`
- the ESLint, stylelint, markdownlint, Prettier, lint-staged, Husky and
  commitlint configuration, `scripts/accessibility-exceptions.mjs` and any
  `tsconfig*.json`
- `.github/`, `renovate.json5` and `.changeset/config.json`
- `scripts/guardrail-write.mjs` and `scripts/guardrail-paths.mjs`
- the root `package.json` and the pnpm workspace configuration `pnpm-workspace.yaml`
- every `AGENTS.md` and `CLAUDE.md`, and `docs/engineering/`
- the behaviour oracle, listed once in
  `packages/behaviour-harness/oracle.mjs` and spread into `guardrailPaths`:
  the behaviour specifications (`components/pages/*.feature`), the step
  registry and definitions, `walk-config.mjs`, `targets.mjs`, `targets/`,
  `target.mjs`, the React target listing (`react-target-names.mjs`), `axe-rules.mjs`, the
  mutation-testing configuration and the contract-check rules; and the
  oracle's own files, `oracle.mjs` and `oracle-guard.mjs`

The Oracle guard, a job of CI Full (`.github/workflows/ci-full.yml`) that
`CI result` requires, also fails a pull request that changes an oracle path
and behaviour code (the modules the declared targets name in `modules`)
together, until a person adds the
`oracle-approved` label after the latest push. A new push removes the label,
and the label workflow (`.github/workflows/oracle-guard.yml`) re-runs the job
when the label changes.
Only a person may add it; the [oracle-label hook](guardrails.md#the-oracle-approved-label)
denies every Claude Code route to it.

## Keeping up to date

The merge queue tests each pull request against `main` in its merge group,
so a pull request is not kept up to date while it waits for CI, an approval
or the queue. Merge `origin/main` into it only when:

1. GitHub reports a conflict with `main` (the pull request's `mergeable` is
   `false`); or
2. the queue dropped it ([Merging](#merging)): a conflict with an entry
   ahead of it (`mergeable` is `false` once that entry merged) or, with no
   conflict, a failed merge group; or
3. the queue refuses to enqueue it because it is behind `main`, although it
   has no conflict.

This is one rule for every lead, orchestrated or not, including
`max-sessions=1`. Then:

- Merge `origin/main` into the branch locally and run the checks through a
  checker, chosen as [Check pass after a merge](#check-pass-after-a-merge)
  sets. Never use `update_pull_request_branch` or GitHub's "Update branch"
  button. Never rebase or force-push.
- Run any review or verification round, and get any new approval, that
  [Approval and review across merges of `main`](#approval-and-review-across-merges-of-main)
  requires. Push, wait for CI on the new head and enqueue again.
- A drop for any other reason, or one that merging `main` cannot recover,
  is reported as "dropped from the queue and not recoverable", with the
  reason, to the session that started the lead, or to the person when none
  did.

### Check pass after a merge

Once a full pass has passed on the branch, the check pass after merging
`origin/main` is a **merge pass**, not a full pass. This replaces the shared
skill's rule to run a full pass after merging the default branch in. It runs:

1. every check in the profile's first two stages (fast checks, builds and
   package checks);
2. `pnpm test:storybook-styles`, because no CI job runs it, and each other
   check of a later stage whose `AGENTS.md` "Before committing" row
   matches a path that:
   - both sides changed: the branch's diff from the merge base and `main`'s
     diff from the merge base both hold it; or
   - had a conflict, or whose merged content differs from what Git merged by
     itself; or
   - the branch's own non-merge commits, or uncommitted work, changed since
     that full pass;
3. when the queue dropped the pull request for a failed merge group, each
   check that failed there;
4. each check that the branch's whole diff routes but that full pass did not
   run, for example because `main` has added it since: it has no result to
   carry.

The first two kinds of path leave out files named `README.md`, which no
later-stage check reads. Every other check's result carries forward from the
last full pass. A later pass on the branch, such as a fix round, is a merge
pass from the same full pass, because its diff then holds `main`'s changes.

The lead computes the paths. With the merge in place, its conflicts resolved
and staged, and before committing it, run

```sh
node scripts/merge-pass.mjs --full-pass <SHA of the last full pass's commit>
```

and copy the checks it prints into the check request, adding those of items 3
and 4. Never add or drop a check by judgment. For each merge since the full
pass, with the branch side `<ours>` and the `main` side `<theirs>`, it uses
these commands:

- both sides: the paths that both
  `git diff --no-renames --name-only <base> <ours>` and the same diff to
  `<theirs>` list, where `<base>` is `git merge-base --all <ours> <theirs>`. A
  file one side renamed and the other edited counts under both its names;
- conflicts and hand edits: the names
  `git merge-tree --write-tree --name-only <ours> <theirs>` lists, and the
  diff from the tree it prints to the merge;
- the branch's own work: the diff of each commit
  `git rev-list --first-parent --no-merges <full pass>..HEAD` lists.

Exit 2 means that it cannot judge the merge: fix what it names (often a
shallow clone, or an `origin/main` not fetched) or run a full pass. Run a full
pass, too, when no full pass has passed on the branch yet, or when the branch
changes the profile's stages or the routing.

An interaction between `main`'s change and the branch's change, in files only
one side touched, is left to the pull request's own CI and the merge group,
which runs every CI job.

### Approval and review across merges of `main`

An [approval](#approval) (a person's for work that needs one: a review or
comment on the named head, as Approval sets, or their own answer, given to
the lead or relayed word for word by an orchestrating session; otherwise the
coordinating session's or the lead's own) and the last clean local code
review both still
cover a later head when:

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
record the decision, and rerun the affected checks and reviews. The exception
is a change that comes from an epic's standing decision ("Standing decisions"
in the shared skill's `parallel-delivery.md`): edit no issue for it, and cite
the record in the Evidence section instead. Never hide a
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

| Step with GraphQL                                    | Replacement                                                                                                     |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `gh pr view`                                         | `gh api repos/{owner}/{repo}/pulls/N`, or the MCP tool `pull_request_read`                                      |
| `gh pr create`                                       | The MCP tool `create_pull_request` with `draft: false`                                                          |
| `gh pr edit`                                         | The MCP tool `update_pull_request` (`title`, `body`, `base`)                                                    |
| `gh issue view`, `gh issue list`                     | `gh api repos/{owner}/{repo}/issues/N`, or the MCP tool `issue_read`                                            |
| `gh pr create --milestone`, `gh pr edit --milestone` | `gh api -X PATCH repos/{owner}/{repo}/issues/<pull request number> -F milestone=<the issue's milestone.number>` |
| `gh pr merge`                                        | The `gh api` merge-queue request in [Merging](#merging)                                                         |
