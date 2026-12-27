# Harness

`@pathableai/harness` is a private workspace of checks that run the
[fixtures](../fixtures/README.md) against the compiled CSS, the component pages
and `@pathableai/react`, and their tests.

## What each check needs

| Check                 | Script                  | Needs                                                |
| --------------------- | ----------------------- | ---------------------------------------------------- |
| Contract              | `check:contract`        | The built styles package (for its utility classes)   |
| Axe                   | `check:axe`             | The built styles package and a Playwright browser    |
| Modules               | `check:modules`         | The built styles package and a Playwright browser    |
| Dark background       | `check:dark-background` | The built styles package and a Playwright browser    |
| Accessibility claims  | `check:claims`          | The built styles package and a Playwright browser    |
| Claims, all shards    | `check:claims:sharded`  | The built styles package and a Playwright browser    |
| Claims affected       | `affected:claims`       | Two built styles packages, unless `--paths-only`     |
| Claims merge          | `merge:claims`          | Claims reports to merge                              |
| React parity          | `check:react-parity`    | The built React package; also runs `--pre-hydration` |
| React server safety   | `check:react-server`    | The built React package                              |
| React CSS coverage    | `check:react-css`       | The built React and styles packages                  |
| `check`               | the first four checks   | The same builds as those checks                      |
| `test`, `test:claims` | the harness's own tests | The same builds as the checks they run               |

`check` runs its four checks side by side
([Running the four harness checks together](../docs/testing/fixtures.md#running-the-four-harness-checks-together)).

Build the styles package with `pnpm --filter @pathableai/styles build` and
React with `pnpm --filter @pathableai/react build`. A check that finds the
styles build missing says so and names that command. `internalCssPath` in
`css.mjs` reads `dist/internal/<slug>.css` through the package root, the
documented exception for internal stylesheets, which have no export; the
fixture checks link it beside the CSS modules of a page with an internal
styles implementation.

## Exports

Another workspace imports a harness module only through a role-named subpath:
`./axe`, `./client-modules` (the React modules allowed to hold client code,
computed from the `clientModules` of the `@pathableai/react` targets in
[`targets/`](../packages/behaviour-harness/targets/)) and
`./modules`. The utility-class rules, the claims declaration rules,
the CSS module helpers and the React example rendering core the harness uses
now come from `@pathableai/component-docs`, which exports them.

## Running a command against scratch fixtures

Every command that reads fixtures takes `--fixtures <dir>`, beside its folder
names and options. Without it, the command reads the fixtures workspace.

```sh
node harness/contract.mjs --fixtures /tmp/scratch-fixtures button
```

The harness tests use this to run the real commands against a folder they
build.
