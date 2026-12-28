# Enforced agent guardrails

Root [`AGENTS.md`](../AGENTS.md#enforced-agent-guardrails) states the rules;
this file says how Claude Code enforces them, through
[`.claude/settings.json`](../.claude/settings.json) and its hooks. Read it
when a hook, permission prompt or denied command stops you, or before you
merge or enqueue a pull request. Paths are from the repository root.

## Suppressions

A `PreToolUse` hook,
[`scripts/claude/no-suppressions-hook.ts`](../scripts/claude/no-suppressions-hook.ts),
blocks `Edit`, `Write` and `MultiEdit` calls that newly add any of the
suppression comments listed in
[No check suppressions](../AGENTS.md#no-check-suppressions). It only looks at
text being added. The Effect language service honours `@effect-diagnostics`
anywhere in a file's text, so outside Markdown the hook blocks that directive
even when no comment opener comes before it. If it blocks you, fix the
underlying problem or ask a human. When the hook's modules cannot be loaded,
as before `pnpm install`, it asks a person instead.
Its Vitest tests run with `pnpm test:tooling`.

## Check configuration

Editing check configuration asks a human first: ESLint, stylelint,
markdownlint, Prettier, lint-staged, Husky and commitlint configuration,
`scripts/accessibility-exceptions.mjs`, any `tsconfig*.json`, GitHub
workflows, the hook itself, `scripts/guardrail-paths.ts` and
`.claude/settings.json`. The `Edit(...)` rules cover the `Write` and
`MultiEdit` tools too.

## Shell writes to guardrail paths

A hook on `Bash`,
[`scripts/claude/guardrail-write-hook.ts`](../scripts/claude/guardrail-write-hook.ts)
(logic in `scripts/guardrail-write.ts`), catches shell writes to the
[guardrail paths](git-workflow.md#guardrail-paths) listed in
[`scripts/guardrail-paths.ts`](../scripts/guardrail-paths.ts), which are
wider than the `Edit(...)` rules above. Before a command runs (`PreToolUse`),
it asks a person when the command names a guardrail path, or for deletes and
copies a directory holding one, together with a redirection, `tee`, `sed -i`,
`perl -i`, `cp`, `mv`, `rm`, `install`, `chmod`, `curl -o`, `find -delete`,
`git apply`, `git checkout … --` or `git restore`, or runs inline interpreter
code (`python -c`, `node -e`, a heredoc to an interpreter) that names one and
calls something write-like. That check reads the command text, so an
obfuscated command can evade it.

After the command, whether it succeeded or failed (`PostToolUse` and
`PostToolUseFailure`), the hook compares the guardrail files Git reports as
changed, ignored ones included, and the commits the command made, with a
record taken just before it ran. If the command changed one it was not asked
about, the hook tells the agent to stop and ask the person to review the
change.

Not reported: changes made before the command (by an approved edit, a person
or a background command); paths and globs the person approved in the ask;
content already seen in the session and not reported before, such as changes
brought back by `git stash pop`; untracked files `git stash` put away; content
restored to the old HEAD's, as by `git reset`; unchanged files in an amended
commit; files a merge the command started left conflicted or auto-merged while
they still hold what Git wrote, a merge commit's Git-made result, and files
`git merge --abort` removes; Husky shims an install creates; and
whitespace-only reformatting of Markdown, including lint-staged's inside
`git commit`.

Known limits: a guardrail file changed by another process while a command runs
is reported as that command's change, including `.claude/settings.local.json`
when a person chooses not to be asked again for a command (the message says
so); a rebase, cherry-pick or revert that changes a guardrail file is reported;
and the after-check does not see what a background command writes once it has
started.

The hook fails closed: it loads its decision module through
`scripts/claude/hook-entry.ts`, because the guardrail list reaches
`@pathableai/behaviour-harness/oracle` by package name and a checkout without
`pnpm install` cannot resolve it. When loading fails, it
asks a person before every command and, after one, tells the agent to stop and
ask, in both cases saying the check could not run and to run `pnpm install`.

If the hook stops you, leave the files as they are and ask a human. Its tests
run with `pnpm test:tooling`.

## The `oracle-approved` label

Only a person may add the `oracle-approved` label that clears the Oracle
guard ([Guardrail paths](git-workflow.md#guardrail-paths)). The hook
[`scripts/claude/oracle-label-hook.mjs`](../scripts/claude/oracle-label-hook.mjs)
denies:

- a Bash command that names `oracle-approved` (any letter case) and invokes
  `gh`, `curl` or `wget`, or names `api.github.com` or `octokit`;
- a GitHub MCP tool call (a tool whose name contains `github`) whose `labels`,
  `label` or `name` input names `oracle-approved`.

Reads such as `grep oracle-approved file`, a `gh` call that does not name the
label and an MCP call that only mentions the label in a body pass. The hook
binds only Claude Code: Codex, OpenCode, Cursor and people are not bound by it.
Like the shell-write hook it reads the command text, so it is a tripwire, not a
sandbox: a label passed through a file (`--input`) or a shell variable is not
seen. Never add the label by any route. The guard itself accepts only a label a
person added after the latest push.
Its tests run with `pnpm test:tooling`.

## Denied commands

Force pushes, `--no-verify`, `HUSKY=0`, `git reset --hard`, `git clean -f`,
environment dumps, `.env` reads and publishing commands are denied.

## Merging

`main` requires GitHub's merge queue.
[Merge timing](git-workflow.md#merge-timing) owns when a pull request is
ready, who approves it and the vetoes no agent merges past, and
[Merging](git-workflow.md#merging) owns the exact request and what to do
after it. This section says only how the settings and the merge hook enforce
them. Never enable auto-merge, never merge a release pull request and never
merge with failing or pending CI.

`gh pr merge`, the GitHub MCP `merge_pull_request` tool, the `gh api` and
`curl` routes to a pull request's `merge` endpoint and the `mergePullRequest`
mutation are not denied in [`.claude/settings.json`](../.claude/settings.json);
auto-merge (`enable_pr_auto_merge`, the `auto_merge` endpoints and the
`enablePullRequestAutoMerge` mutation) remains denied. Three merge routes run
without a permission prompt: the merge-queue request below, which is the route
for `main`; the pinned merge
`gh api -X PUT repos/PathableAI-org/styles/pulls/<number>/merge -f merge_method=squash -f sha=<head SHA>`,
the fallback only when GitHub reports `main` does not require a queue; and the
GitHub MCP `merge_pull_request` tool.

The allow rule for the pinned merge is
`Bash(gh api -X PUT repos/PathableAI-org/styles/pulls/*/merge *)`. Its `*`
matches any text, so a `PreToolUse` hook,
[`scripts/claude/merge-command-hook.mjs`](../scripts/claude/merge-command-hook.mjs),
denies every command the rule could match that is not exactly that form, with
a 40-character head SHA, nothing before it but the start of the command or
`&&`, `||`, `;` or a newline (so no wrapper such as `xargs` or `timeout` and no
pipe into it), and nothing after it but the end of the command or a shell
operator; a person runs any other merge form. The same hook denies a
`merge_pull_request` call unless it names owner `PathableAI-org`, repo
`styles` and `merge_method: squash`. That tool takes no head SHA, so it cannot
pin the head: merge with the `gh api` form, whose `sha` makes GitHub refuse a
head that has moved.

The merge-queue request adds a pull request to the queue `main` requires,
which rejects the pinned merge:
`gh api -X PUT repos/PathableAI-org/styles/pulls/<number>/merge-async -f merge_action=merge_queue`,
allowed by
`Bash(gh api -X PUT repos/PathableAI-org/styles/pulls/*/merge-async *)`. The
same hook denies every command that rule could match that is not exactly that
form, with no `merge_method`, `commit_title` or `commit_message` and the same
rules for what comes before and after it. That request takes no head SHA
either, so the agent checks the head on GitHub equals the approved SHA
immediately before it; the queue then builds a merge group and reruns the
required checks, and a head change after enqueueing drops the pull request
from the queue. The few seconds between that check and the request remain open
([Merging](git-workflow.md#merging)).

A hook's deny is used because it is the decision the documentation says wins
over an allow rule. When the whole command is one exact `gh api` merge or
queue request and nothing else, the hook returns an `allow` decision with its
reason, because the allow rule alone did not get an Auto mode session past
Auto mode's classifier; a compound command that holds the exact form gets no
decision, since an allow would cover its other parts too. The hooks
documentation says a hook's allow skips the permission prompt but does not say
whether it gets past the classifier, so it is not yet known whether a session
in Auto mode can merge this way. The hook reads the command text, so it also
denies a shell command that only quotes a non-exact form; edit such text with
the `Edit` tool. Its tests run with `pnpm test:tooling`.

## What runs without a prompt

Day-to-day git work (`add`, `commit`, `checkout`, `switch`, `merge`, `pull`,
`stash`, `tag` and non-force `push`), read-only git and `gh` commands and the
check scripts in [Before committing](../AGENTS.md#before-committing) run
without a prompt. Force pushes and `--no-verify` remain denied.
