# Behaviour harness agent instructions

Read [README.md](README.md) first. The feature-file and target rules live
there.

- Never add or change a registry entry or parameter type in `registry.mjs`
  without saying in the pull request that a person must approve it before it
  merges.
- Keep `registry.mjs` and `definitions.mjs` in step; `pnpm check` fails when
  they disagree.
- The `node:test` unit tests (`pnpm test`) are synthetic and launch no
  browser. The browser tests in `browser/` run under `pnpm test:browser`
  (Playwright). Plant a fault in a test's own target, never as a branch in
  `reference/` or the harness code.
- Axe's disabled rules live only in `axe-rules.mjs`; the fixture check
  (`harness/axe.mjs`) and the walks both import them from there. Nothing else
  here is exported.
- The markup contract's rules live only in `markup-contract.mjs`; a person
  approves a change to them. They read the fixtures and the built styles; they
  never read the implementation under test, and nothing turns them off.
