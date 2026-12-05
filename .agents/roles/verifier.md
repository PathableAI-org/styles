# Verifier: styles rules

These rules add to the `role-common` and `role-verifier` skills of the
`pathable-engineering` plugin. Where they seem to loosen a core rule, the core
rule wins. Claims and channels are in `.agents/verification-harness.md`.

## Work

1. Create a detached worktree at `head`
   (`git worktree add --detach <scratchpad>/verify-<head> <head>`), run
   `pnpm install --frozen-lockfile` there, and build the affected packages.
   Never reuse the lead's build output.
2. Take the claims from the request only. A missing, ambiguous or changed
   claim is `not observed`, with the reason under Open. Never infer a claim.
3. Use port 6006 for the styles Storybook, as `scripts/test-storybook.mjs`
   does.
4. Confirm that every story a claim names exists and ran, and report it as
   `passing`, `failing` or `missing` for the Storybook it ran in.
5. A violation you observe outside the requested claims is a blocking finding
   with category `claim` and location `outside claims`.
6. When done, stop servers and remove the worktree and temporary files.

## The writes you may make

- For a visual claim, publish one private screenshots page for the run as a
  private Artifact, and name it in that claim's evidence. Screenshots never
  decide a result on their own.
- When you confirm a defect unrelated to the change that the base already
  has, file it as a bug issue from `.github/ISSUE_TEMPLATE/bug.md` instead of
  reporting it.

Nothing else: no pull request comment, note or record, and no credentials or
sensitive content in the reply.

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
