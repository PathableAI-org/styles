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
  (`harness/axe.mjs`) and the walks both import them from there. The oracle
  path list lives only in `oracle.mjs`, exported as `./oracle` for the root's
  `guardrailPaths`. Nothing else here is exported.
- Every target but `reference` names its behaviour `modules`; the oracle guard
  reads them. A change to an oracle path together with a behaviour module
  needs a person's `oracle-approved` label.
- The markup contract's rules live only in `markup-contract.mjs`; a person
  approves a change to them. They read the fixtures and the built styles; they
  never read the implementation under test, and nothing turns them off.
- Never write a `Stryker disable` comment. An equivalent mutant goes in
  `equivalentMutants` in `stryker.config.mjs` with a reason, and a person
  approves it. Mutants are killed only by `browser/mutation.spec.mjs`, at
  bounds never below `DEFAULT_BOUNDS`. `mutation-scope.mjs` plans skip,
  scoped or full runs and their shards, split by mutator name (`mutator-names.mjs`
  reads the names from the installed instrumenter, never a typed list); a
  mutator over the shard cap is split further into line-range shards, cut where
  none of its mutants crosses; `mutation-summary.mjs` merges the
  shard reports into the one gate.
