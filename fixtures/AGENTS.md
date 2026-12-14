# Agent Instructions: fixtures

This folder is the private workspace `@pathableai/fixtures`. It holds the
canonical HTML fixtures and React examples that the human documentation, the
consumer agent guidance and the checks are built from, and the reader and data
checks for them.

- The fixtures are the `<state>.html` and `<state>.jsx` files in the component
  folders. How to write one, its layout and the ARIA rules are in
  [`README.md`](README.md). Read it before changing a fixture.
- Code outside this folder reads the fixtures only through the package's
  reader, `readFixtures`, as
  [`README.md`](README.md#reading-fixtures-from-code) says, never by a path.
- The rules for a folder's layout, file names, example pairing and description
  comment are in the reader, [`checks/reader.mjs`](checks/reader.mjs). The
  rules for the markup and the React example format are in
  [`checks/`](checks/). Each rule lives once, in one of them; add a rule there
  and keep no copy of it.
- The checks that need built packages, a browser or another workspace are in
  the [`harness/`](../harness/) workspace, not here, as
  [Fixture checks](../docs/testing/fixtures.md) says.
- The root [`AGENTS.md`](../AGENTS.md) routes the checks a change needs:
  `pnpm --filter @pathableai/fixtures check` and `test`, which need no build.
- The workspace depends on no other workspace in this repository.
