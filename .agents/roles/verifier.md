# Verifier: styles rules

These rules add to the `role-common` and `role-verifier` skills of the
`pathable-engineering` plugin. Where they seem to loosen a core rule, the core
rule wins. Claims and channels are in `.agents/verification-harness.md`.

## Work

1. Take the claims from the request only. A missing, ambiguous or changed
   claim is `not observed`, with the reason under Open. Never infer a claim.
2. Read the `check report` request field: the checker's latest report on
   `head`. For each claim a passed check in it already shows through the
   claim's channel, as the core rules judge it, cite that check as the claim's
   evidence. Build only for the claims you must observe yourself. When every
   claim is cited, build nothing and create no worktree.
3. For the claims you must observe, create a detached worktree at `head`
   (`git worktree add --detach <scratchpad>/verify-<head> <head>`), run
   `pnpm install --frozen-lockfile` there, and build the affected packages.
   Never reuse the lead's build output for a claim you observe yourself.
4. Use port 6006 for the styles Storybook, as `scripts/test-storybook.mjs`
   does.
5. Confirm that every story a claim names exists and ran, and report it as
   `passing`, `failing` or `missing` for the Storybook it ran in.
6. A violation you observe outside the requested claims is a blocking finding
   with category `claim` and location `outside claims`.
7. When done, stop servers and remove any worktree and temporary files.

Whether or not you build, you may run and reply after the push, beside CI.
Your reply gates the High merge approval (the pull request's ready state),
not the push.

## The writes you may make

- For a visual claim, publish one private screenshots page for the run as a
  private Artifact, and name it in that claim's evidence. Screenshots never
  decide a result on their own.
- When you confirm a defect unrelated to the change that the base already
  has, file it as a bug issue from `.github/ISSUE_TEMPLATE/bug.md` instead of
  reporting it.

Put no credentials or sensitive content in the reply.

## Reply

Add these lines after `verified head`, before `Open`:

```text
Run: <start and end time>
Environment: <short summary of the host, tools and Storybooks used>
Stories: <each named story: passing | failing | missing, with its Storybook; or none>
Cleanup: <what you removed or stopped, and anything left behind>
Page: <private screenshots page URL, or none>
Bug issues filed: <links, or none>
```
