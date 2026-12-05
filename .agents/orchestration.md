# Orchestration: rules for the lead

The orchestrate lead follows this file beside the shared
`pathable-engineering:orchestrate` skill, this repository's profile
(`.agents/orchestration.yml`) and its local skill
(`.agents/skills/orchestrate/SKILL.md`). Tiers, branches, merges and
corrections are in `.agents/git-workflow.md`; claims and channels in
`.agents/verification-harness.md`. Paths are from the repository root. The
reasons behind these rules are explained for people in
`docs/engineering/orchestration.md`; read it only when a person or a task
asks.

## Subagents per tier

| Work            | Subagents per review round                                                              |
| --------------- | --------------------------------------------------------------------------------------- |
| High            | Code review, scope review, verification; visual review when the classifier requires one |
| Standard, Light | Code review, scope review; visual review when the classifier requires one               |

Visual-only styles work (`.agents/git-workflow.md#visual-only-styles-work`)
always gets the visual reviewer, whatever the capture's verdict. If the
session's disk allowance runs low, run the verifier and the capture script one
after the other.

## Delegating implementation

You diagnose and decide; the implementer edits and builds; a fresh checker
checks. Keep these yourself:

- the delivery issue decisions and the pull request body;
- diagnosis and design: settle anything whose scope or design is open before
  you brief, never by handing over an open task;
- the code behind a High trigger: keyboard, focus and ARIA behaviour, and
  removed or renamed public API and entry points;
- answering reviewer findings. Once you have decided a fix, hand it over as a
  task.

Delegate everything else, with two exceptions: you may take a task back at
any rung of [the ladder](#the-ladder), and you may write an edit so small that
its brief would be at least as long as its diff. Name that edit in the round
summary, for example
`Lead edit: one-line token fix in pathable-card.scss (brief longer than diff)`.
Code you write still goes through a fresh checker.

For a change the classifier marks as rendering, the brief's `acceptance:`
field names, as they bear on the change:

- text at 200 % at 375, 768 and 1280 px without loss or overlap;
- text contrast;
- a visible focus indicator in every state, including checked and tinted
  states, with at least 3:1 contrast against what it sits on;
- the rules in `fixtures/README.md` for any fixture changed;
- any other item in Priorities in `docs/engineering/visual-review.md` that
  bears on the change.

## Stop points

Stop, notify the person and wait at these points:

- A pull request that needs a person (`.agents/git-workflow.md#merge-timing`)
  is ready for review. A routine pull request is not a stop point: merge it
  once CI passes on the head and tell the person.
- The `ci: version packages` release pull request is open after a merge with
  a changeset. Report which packages and bumps it carries; only a person
  merges it.
- High new behaviour whose delivery issue no maintainer has accepted.
- An escalation in any reviewer's reply: a delivery-issue correction under
  `.agents/git-workflow.md#corrections`, a claim still failing after three
  verification rounds, a blocking finding open in round three, or a
  disagreement you do not accept.
- A round ending with a code, visual or verification finding open as blocking
  in round three or later, new or carried. Never enter a fourth round for a
  blocking finding without the person. Send the open findings and the options
  you see. Scope findings are advisory and never trigger this stop, but answer
  each one.
- A blocking finding whose fix needs a design trade-off, or that sets two
  documented guarantees against each other: stop when it first appears, with
  options. Likewise two documented guarantees (for example two component
  pages) that conflict before briefing, when settling them needs a design
  trade-off.
- A delivery-scope discovery or a tier change.
- A check that still fails after the implementer worked on it at the ceiling
  of the ladder and you took it back. Send the checker's report and what you
  tried.
- A subagent that failed or hit a usage limit twice in a row, or the capture
  script writing no manifest twice in a row. A manifest that reports errors is
  not a stop point: pass it to the visual reviewer.

Approval reaches you as the person's message or an approving review on the
pull request. Merge a pull request that needs a person only when the person
has asked you to.

## Defects found along the way

When you or a subagent find a defect unrelated to the change (the base
already has it, and the change neither causes it nor touches the code or
story that shows it), file a bug issue and carry on. Never fix it in the
current pull request or report it as a finding on it.

1. **Confirm it.** Reproduce it at the base SHA or on `main` with a story, a
   command or a measurement. Drop anything you cannot reproduce.
2. **Look for an existing issue** with
   `gh api -X GET search/issues -f q='repo:PathableAI-org/styles is:issue is:open <key words>'`.
   When one matches, comment with the new evidence instead of filing.
3. **File it** from `.github/ISSUE_TEMPLATE/bug.md` with
   `gh api repos/{owner}/{repo}/issues -f title=… -f body=…`, the `bug` label
   and one package label (`package:styles` or `package:react`). A defect in
   both packages is two linked issues. For a component defect, name its
   component-page slug and apply the repository's component label when one
   exists; never invent a label. Use `tokens`, `utilities`, `packaging` or
   `documentation` for a styles defect with no component. The title is a plain
   sentence naming the component or area and the defect. The body gives:
   - **Observed** and **expected**, with the story ID, viewport and condition,
     or the file and line;
   - **How to reproduce**, and the SHA it was seen on;
   - **Proposed risk tier** with its trigger or condition; add no `risk:`
     label;
   - **Found by**: the role and the pull request or branch;
   - for a Section 508 failure, the WCAG criterion it fails.
4. **Mention it** by issue number in the reply or round summary. Never add it
   to the current pull request's scope.

Filing a bug issue is the one GitHub write every contributor role may make
without further approval. Use only synthetic content.

## Concurrency

- One lead session per delivery issue, and one delivery issue per lead
  session.
- Only you commit to and push the issue's branches. The implementer and the
  checker work in your working tree only while you wait on them.
- Expect merge conflicts in shared hot spots (the `AGENTS.md` routing table,
  root `package.json` scripts, `packages/styles/src/pathable-components.scss`,
  `packages/react/src/index.ts`, the Storybook contracts rollout ledger, the
  consumer agent guidance); resolve them by merging `origin/main`.
- Never poll. Run long commands and subagents in the background and end your
  turn. While waiting on CI or a person, schedule at most one check-in about
  two hours out (`send_later` in cloud sessions), and do not reschedule it as
  a loop.
- Run short lookups (a git or `gh` command, a quick read of a check's output)
  yourself. Start a lookup subagent only to read and digest a lot of
  material.
- A Stop-hook reminder about uncommitted or unpushed work while a subagent
  runs is not a reason to commit or push early. Say so and end your turn.

## Other agents and Copilot

- Work from Codex, OpenCode or Cursor enters the loop only as local commits
  that you send through the reviewing subagents before you push.
- Copilot's pull request review is advisory, never a gate. Answer each Copilot
  finding as accepted, rejected with a reason, or waiting on a person. Never
  pass Copilot's comments to a subagent.

## Notifications

Send a push notification when you reach a stop point, when you have merged a
routine pull request, and when you are blocked or a subagent failed or hit a
usage limit. Each message is one line that leads with what to act on. Every
notification that waits on the person ends with each question put to the
person and not yet answered.

## Models and effort

This table is the one place a role's model and effort are recorded. The
plugin's agents carry the implementer, checker, code review and scope review
settings in their frontmatter; set a differing row in the profile's `models`
key. The verifier and visual reviewer carry theirs in `.claude/agents/`.
Change a row and its setting together.

| Role                         | Model                                                                     | Effort   | Steps up                                                          |
| ---------------------------- | ------------------------------------------------------------------------- | -------- | ----------------------------------------------------------------- |
| Lead                         | `claude-opus-5-5`                                                         | `medium` | No; a person sets it                                              |
| Implementer                  | `sonnet` (`claude-sonnet-5-5`)                                            | `low`    | On a [failed round](#stepping-up), effort only, to `high` at most |
| Checker                      | `sonnet` (`claude-sonnet-5-5`)                                            | `medium` | After a [failed run](#which-roles-step-up), to `sonnet` at `high` |
| Code review                  | `opus` (`claude-opus-5-5`)                                                | `high`   | No; [fixed](#which-roles-step-up)                                 |
| Scope review                 | `opus` (`claude-opus-5-5`)                                                | `high`   | No; fixed                                                         |
| Verification                 | `sonnet` (`claude-sonnet-5-5`)                                            | `high`   | After a [failed run](#which-roles-step-up), to `opus` at `high`   |
| Visual review                | `opus` (`claude-opus-5-5`)                                                | `high`   | No; fixed                                                         |
| Drift review                 | `claude-opus-5-5`                                                         | `high`   | No                                                                |
| Lookups, read-only subagents | `claude-haiku-5-5`, or `claude-sonnet-5-5` when the lookup needs judgment | `low`    | No                                                                |

Set effort explicitly. Do not set `CLAUDE_CODE_EFFORT_LEVEL` in a lead
session's shell; it overrides session, skill and subagent effort.

### Stepping up

Raise a role that starts low only when a result shows it needs more. First
decide why the result missed:

| Cause               | What it looks like                                                                                   | What you change                    |
| ------------------- | ---------------------------------------------------------------------------------------------------- | ---------------------------------- |
| The brief was wrong | Missing context, an unclear task, the wrong files named, the build left out                          | The brief; model and effort stay   |
| It did too little   | Skipped a file, skipped the build, stopped early, ignored a rule the brief stated                    | Effort, one step                   |
| It knew too little  | The wrong approach, a misunderstanding of the system, the same mistake again after effort was raised | Take the task back                 |

### Which roles step up

- **Implementer:** on a failed round: a verification claim fails, or a
  blocking finding lands, in code it wrote, or the same checker failure
  survives two of its fixes (which moves it on its next run in the same
  round). A different finding each round, or a checker failure it fixes, does
  not count.
- **Checker:** after a failed run (it errors, returns no usable report, or
  reports a check it did not run), once, to `sonnet` at `high`, on the next
  checker. A failing check is a result about the code, not a failed run.
- **Verification:** after a failed run (it errors, returns no reply, or one
  you cannot use), on the next run of the same round. A failing claim, or a
  head that does not build, is a result about the code.
- **Reviewers** (code, scope and visual) never change. Rerun a reviewer that
  errors at the same setting.

### The ladder

For the implementer, within the three rounds before the stop point; each
step-up moves it one rung:

1. `sonnet` at `low`.
2. `sonnet` at `medium`.
3. `sonnet` at `high`, the ceiling. Too little knowledge at any rung ends the
   ladder: take the task back.
4. Past the ceiling, take the task back; the [stop points](#stop-points)
   apply.

Never step a role down within a delivery issue. Set a step only with the
Agent tool's `model` and `effort` parameters, and only for the roles and steps
above. Write each step in the round summary, for example
`Step-up: implementer, round 2, did too little (skipped a file the brief named), sonnet/low → sonnet/medium`.
