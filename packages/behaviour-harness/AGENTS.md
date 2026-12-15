# Behaviour harness agent instructions

Read [README.md](README.md) first. The feature-file and target rules live
there.

- Never add or change a registry entry or parameter type in `registry.mjs`
  without saying in the pull request that a person must approve it before it
  merges.
- Keep `registry.mjs` and `definitions.mjs` in step; `pnpm check` fails when
  they disagree.
- Tests are synthetic and launch no browser.
