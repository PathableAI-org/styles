# HTML fixtures

The top-level [`fixtures/`](../../fixtures/) workspace package
(`@pathableai/fixtures`, private) holds canonical HTML for static
`@pathableai/styles` components: one folder per component page, one file per
state. A fixture is the reference markup a consuming application copies, so
it models classes, structure and ARIA exactly as a well-built client
application should write them. The workspace is data: its reader
`readFixtures` is the one way code reads the fixtures, and its own checks
cover only the fixture files. The checks that need built packages, a browser or
several workspaces together are in the top-level [`harness/`](../../harness/)
workspace (`@pathableai/harness`, private).

How to write a fixture, and the ARIA rules fixtures are held to, are in
[`fixtures/README.md`](../../fixtures/README.md). This page covers how the
fixtures are checked.

Fixtures exist for the official components, one folder each. A fixture may be
paired with a React example ([React examples](#react-examples)), and converted
component pages
take their examples from them ([`components/README.md`](../../components/README.md)).

Where a fixture and today's markup differ, the markup moves to the fixture.

## The checks

Each check takes a list of component folders and defaults to every folder.

| Check           | Command                                                   | Runs on                                                  |
| --------------- | --------------------------------------------------------- | -------------------------------------------------------- |
| Fixture data    | `pnpm --filter @pathableai/fixtures check`                | Every fixture: the reader, html-validate, React examples |
| Data tests      | `pnpm --filter @pathableai/fixtures test`                 | The data workspace's own unit tests                      |
| Contract        | `pnpm --filter @pathableai/harness check:contract`        | Every folder                                             |
| axe             | `pnpm --filter @pathableai/harness check:axe`             | Every folder                                             |
| Modules         | `pnpm --filter @pathableai/harness check:modules`         | Every folder                                             |
| Dark background | `pnpm --filter @pathableai/harness check:dark-background` | Every folder                                             |
| Harness tests   | `pnpm --filter @pathableai/harness test`                  | The harness's own unit tests, except the claims tests    |
| Harness checks  | `pnpm --filter @pathableai/harness check`                 | The four harness checks above, side by side              |

The data check and its tests need no build. The harness checks need the styles
and React builds. The accessibility claims check (`check:claims`) and its
tests (`test:claims`) belong to the harness and are separate from these; see
[Accessibility claims](accessibility-claims.md). The harness `test` runs every
`harness/*.test.mjs` file except the `claims*` ones, which only `test:claims`
runs. Every harness command that reads fixtures takes `--fixtures <dir>`, a
folder of fixtures to check instead of the fixtures workspace's own, and passes
it to the reader as `dir`; the reader reads no environment variable. The
harness tests use it to run the real commands against a scratch folder. See the
[harness README](../../harness/README.md).

Run locally, axe also checks any folders CI defers (see [In CI](#in-ci)); none
are deferred now, so any violation or incomplete result is a real failure.

- **Fixture data** (`pnpm --filter @pathableai/fixtures check`) reads every
  fixture through `readFixtures`, which fails on a folder layout or file name
  problem, an example with no matching fixture, or a malformed description
  comment, then runs html-validate and the React example rules that need no
  other workspace.
- **html-validate** uses the `html-validate:recommended` and
  `html-validate:a11y` presets, plus `no-missing-references`, with
  `no-redundant-role` allowing only `role="list"` on a `<ul>`,
  `prefer-native-element` allowing `role="listbox"` for a combo box's list,
  and `void-style` requiring self-closed void elements (as Prettier writes
  them), loaded
  explicitly from `fixtures/.htmlvalidate.json`. It rejects inline
  `html-validate-*` directive comments. It is cheap, so CI runs it on every
  fixture.
- **Contract** fails when a folder is not named after a page
  in `components/`, when a
  `pathable-*` class in a fixture is not in the `classes` of any module in
  `@pathableai/styles/dist/css/manifest.json`, when a `pathable-` class in a
  fixture that `dist/utilities.css` defines (the package ships none) is
  not declared by the `classes` front matter of any page, or when a non-default variant in the
  page's front matter has no fixture using its modifier class. Classes are
  read by parsing each fixture, so only element `class` attributes count, not
  `data-class` and the like or markup inside comments. It reads the page and
  the CSS with the same code as the component-page check
  (`packages/styles/scripts/`).
- **axe** loads each fixture into a `<main>` on a page that links the CSS
  modules the fixture needs (its classes' owners in the manifest, what they
  require, `base.css` and `utilities.css`), not `styles.css`, in Chromium at 1280 px and 375 px wide, and runs
  `@axe-core/playwright`. Only the page-level rules `region`,
  `landmark-one-main` and `page-has-heading-one` are off. It also fails when
  two buttons or links in a fixture share an accessible name. Any violation
  fails, and so does any axe "incomplete" result; there is no exceptions
  mechanism or allowlist. Each is listed with its nodes in the output and in
  the GitHub job summary. It writes a JSON report to
  `harness/.cache/axe-report.json`, or to `FIXTURES_AXE_REPORT`. It fails
  if a linked stylesheet does not load.
- **Modules** renders each fixture twice, at 1280 px and 375 px wide: once on
  a page that links only `dist/styles.css`, once on the module page axe uses.
  After the fonts load, it reads every property of `getComputedStyle` for
  every element under `<html>` (not the `<head>`) and its `::before` and
  `::after`, and compares the two pages element by element. Any difference
  fails, and each is printed with the element path, the property and both
  values (the first 20 per fixture and viewport). It checks that the modules
  split the bundle without changing what a fixture renders.

The harness contract, axe and modules checks need the built stylesheet, so run
`pnpm --filter @pathableai/styles build` first.

### Running the four harness checks together

`pnpm --filter @pathableai/harness check` starts the contract, axe, modules
and dark background checks at the same time (`harness/check-all.mjs`). Folder
names and `--fixtures <dir>` go to all four. Each output line starts with its
check's name, such as `[axe]`. Every check runs to its end even when another
fails, and nothing is retried. The command exits 1 when any check fails, and
its last lines name each failed check with the command that runs it alone.

On 4 vCPUs it takes about 4.6 minutes, against 10 minutes for the same four
checks one after another (718 runs each for axe, modules and dark background,
measured on 2026-12-27). Beside the harness `test` and `test:claims`, as a
check pass runs it, it takes about 6 minutes. These times grow with the
fixtures.

### How the modules are cut

The modules are slices of `dist/styles.css` in `pathable-all.scss` order, not
separate compiles: one per wrapper, `shared-input` and `shared-alert` for the
USWDS rules several wrappers extend, `shared-form-control` and
`shared-form-control-box` for form-control rules moved out of `button`, `base`
and `utilities`. A module page
loads the needed modules and their `requires` in manifest order, so it holds a
subset of the bundle's rules in bundle order.

## In CI

Every fixture check runs in exactly one job of
[`.github/workflows/ci-full.yml`](../../.github/workflows/ci-full.yml), in
parallel, each on every fixture folder. `CI result` requires them and treats a
skip as passing. The jobs run on a pull request that changes `fixtures/**`,
`harness/**`, `components/*.md`, `components/pages/*.md`,
`packages/styles/scripts/check-component-pages.mjs`, `components/**/*.ts`,
`components/package.json`, `packages/tooling/src/markdown.ts`,
`packages/tooling/package.json`,
`build-css-modules.mjs`, `build-css-modules.test.mjs`,
`strip-usa-selectors.mjs`, `strip-usa-selectors.test.mjs` or
`check-packed-css.mjs`,
`packages/styles/src/**`, `packages/styles/package.json`, `pnpm-lock.yaml`,
`pnpm-workspace.yaml`, `patches/**`, `.github/actions/setup/**`,
`.node-version` or the workflow itself, and on every manual run and merge-queue merge group.
`fixtures-harness` also runs when a
pull request changes `packages/react/**` or any file under `components/`.

| Job                                                                  | Runs                                                                                                                                                                                                                                                                                                |
| -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `fixtures-static` (Fixture lint, html-validate and CSS module tests) | markdownlint and Prettier on `fixtures/`, because CI Full's Prettier job does not cover HTML; the CSS module build tests (`test:css-modules` in `@pathableai/styles`); the fixture data check (`pnpm --filter @pathableai/fixtures check`, which includes html-validate) on every folder. No build. |
| `fixtures-harness` (Fixture harness tests and contract check)        | After building both packages, the data tests (`@pathableai/fixtures test`) and the harness tests (`@pathableai/harness test`, without the claims tests), including the integration tests that feed known-bad markup through each check, and the contract check on every folder.                     |
| `fixtures-axe` (Fixture axe)                                         | After building styles, axe on every folder except those in `AXE_DEFERRED_FOLDERS`, which currently lists no folder; uploads the axe report as the `fixtures-axe-report` artifact.                                                                                                                   |
| `fixtures-axe` (Fixture axe), after the axe step                     | After a successful styles build and after axe, even when axe failed, `check:dark-background` on every folder; uploads its report as the `fixtures-dark-background-report` artifact.                                                                                                                 |
| `fixtures-modules` (Fixture modules)                                 | After building styles, the modules check (`check:modules`) on every folder.                                                                                                                                                                                                                         |

The dark background check wraps every fixture in `pathable-dark-background`
and runs only axe's `color-contrast` rule at a desktop and a phone viewport. It
fails on any finding not listed in `RECORDED_FINDINGS` in
[`harness/dark-background.mjs`](../../harness/dark-background.mjs), each
entry naming DEV-120, which records the known limit, and on a recorded entry
that no longer matches. A finding that the base CSS did not have is fixed in
the CSS, never recorded. It writes `harness/.cache/dark-background-report.json`,
or the path in `FIXTURES_DARK_REPORT`, which CI sets so it can upload the report.

A folder joins `AXE_DEFERRED_FOLDERS` only with a maintainer's acceptance and
a tracking issue.

The claims jobs of `ci-full.yml`, which `CI result` requires, run
`test:claims` and `check:claims` on a pull request that changes
`components/*.md`, `components/pages/*.md`, `fixtures/**` or the styles
source or build, on every
manual run and merge-queue merge group, and on every push to `main`.
`accessibility-claims-affected` chooses the enrolled components to check: on
a pull request only those the change affects, on a push, manual run or merge
group every one
([Affected components](accessibility-claims.md#affected-components)). Then
`accessibility-claims-declarations`,
a matrix `accessibility-claims (<shard>)` of browser conditions, and
`accessibility-claims-report`, which merges their reports
([Accessibility claims](accessibility-claims.md#running-the-checks)).

## React examples

The checks below cover the React parity, server-safe and CSS coverage
guarantees. The **Supported React versions** guarantee is checked by the
React unit tests ([React unit tests](README.md#react-unit-tests)).

A fixture may be paired with `<state>.jsx`, a React example in the same
folder ([format](../../fixtures/README.md#react-examples)). The contract check
(`harness/contract.mjs`, rules in `fixtures/checks/react-examples.mjs`)
parses each example with the TypeScript compiler; the reader fails a missing
matching fixture, and the checks fail a file that is not imports followed by one JSX expression, an import that is not
a named public value export of `@pathableai/react`, and a folder with some
examples where an HTML fixture has none. A folder with no example is not
checked, except an official component folder (a page static and public in styles with a public React implementation),
which needs React examples.

A page's
[client-only states](../../components/README.md#client-only-states) need no
example. Because the coverage rule reads that declaration, it runs in the
harness contract check, not in the fixtures workspace's `check`.

The public exports are read from the built types entry of
`@pathableai/react`, and only when an example exists, so run
`pnpm --filter @pathableai/react build` before the contract check on a folder
with examples. The harness tests inject a set of exports and need no React
build. The `fixtures-harness` job of CI Full builds both packages and runs the
contract check on every folder, examples included; the `react-parity` job,
which also builds both packages, runs the parity check and the server-safe
check on every example.

The html, axe and modules checks read only the `.html` fixtures and ignore
`.jsx` files.

### The parity check

`pnpm --filter @pathableai/harness check:react-parity` (`harness/react-parity.mjs`)
renders each example and compares it with its fixture. It is not part of the
`check` aggregate, and the `fixtures-*` jobs do not run it; the `react-parity` job does.

For each example it:

1. parses it with the same TypeScript parse as the contract rules, so the two
   cannot disagree; an example with format errors reports them and is not
   rendered;
2. compiles it with the TypeScript compiler and imports it from the fixtures
   package, so `@pathableai/react` resolves through its package `exports` to
   the built package, as a consumer's build would;
3. renders it to static markup and compares it with the fixture
   (`harness/compare.mjs`): IDs are renumbered with their references
   rewritten, and attribute order, class order, comments and whitespace do not
   matter, while elements, attributes, classes (so a wrapper, a wrong class or
   a `style` attribute fails) and reader-visible text do;
4. renders it twice in one tree and compares that with two copies of the
   fixture whose IDs are suffixed: IDs must stay unique, and every ID, label
   and ARIA reference must resolve inside its own copy. IDs the example writes
   itself as string-literal `id` attributes are the consumer's choice, so each
   copy is compiled with them, and the literal references to them, suffixed
   `-a` or `-b`; IDs a component renders stay checked.

React 19's static render hoists a `<link rel="preload" as="image">` to the
start of the markup for any `<img>` with a string `src`. The check drops that
link when the markup holds an `<img>` with exactly that `src`; a preload link
with no matching image stays and fails the comparison.

A mismatch prints both normalised markups and a line diff (`-` fixture,
`+` rendered). CSS that the built package imports is recorded instead of
failing, and the check prints the list; `recordedCssImports()` exposes it for
a CSS-coverage check. With no React examples the check passes and says
`no React examples; nothing to check`; with examples and no built package it
fails and names `pnpm --filter @pathableai/react build`.

Run it locally after building both packages:

```sh
pnpm --filter @pathableai/styles build
pnpm --filter @pathableai/react build
pnpm --filter @pathableai/harness check:react-parity
```

CI Full runs it in the `react-parity` job, which also builds both packages;
the harness tests and the contract check run in the `fixtures-harness` job
([In CI](#in-ci)). The `react-parity` job runs when a pull
request touches the React package, `fixtures/`, `components/`, the lockfile,
the shared setup action, the Node version file (`.node-version`) or the
workflow, and on every manual run and merge-queue merge group, and
`CI result` requires it (a skipped job counts as
passing). The harness tests use plain-element examples
and a fake package, so they need no React build.

#### The pre-hydration mode

`check:react-parity` also runs `node react-parity.mjs --pre-hydration`
(`harness/react-pre-hydration.mjs`, `checkPreHydrationParity`), which compares
the markup a server sends before an example's client part hydrates with its
static fixture. It renders each example as a React Server Component with
React's Flight renderer exactly as the server-safe check does, so an allowed
client module becomes a client reference. In a normal Node process it then
decodes that output with `react-server-dom-parcel`'s Node client, resolving
each client reference to the real built module, and renders it to HTML with
`react-dom/server`. Nothing hydrates and no effect runs. That HTML is compared
with the fixture by the parity comparison rules; a failure reads
`<folder>/<state>.jsx (pre-hydration): <mismatch>`, and a render error from
the Flight step is a failure of the mode. A component that gains behaviour
shows here that it still reads as its static fixture without JavaScript.

### The server-safe check

`pnpm --filter @pathableai/harness check:react-server`
(`harness/react-server.mjs`) proves each example renders as a React Server
Component with no client boundary, except in the built modules `ALLOWED_CLIENT_MODULES`
names: the `clientModules` that the `@pathableai/react` conformance targets
declare in
[`targets/`](../../packages/behaviour-harness/targets/). Like the parity check
it is not part of the `check` aggregate.

For each example it compiles the example as the parity check does (an example
with format errors reports them and is not rendered), then:

1. scans for `'use client'`: for each name the example imports from
   `@pathableai/react`, it starts at the built entry the package's `exports`
   names, finds the module that defines the name by following re-exports, and
   checks that module, every module it reaches by relative static imports, the
   entry and every module on the re-export path. A module whose directive
   prologue holds `'use client'` fails, unless it is an allowed client
   module: the scan stops there. The set of built modules with the directive
   must also equal the allowlist exactly, so a directive in any other module,
   or a missing one in an allowed module, fails;
2. renders it in a child Node process started with `--conditions=react-server`,
   with React's Flight renderer from `react-server-dom-parcel`, importing
   `@pathableai/react` through the built package's `exports`. State, effects
   and event handlers on host elements fail by construction, and a module that
   cannot load under that condition (for example a named `useState` import)
   fails at load. An allowed client module is not loaded: each of its exports
   is a client reference, so what the example passes to it, such as a server
   component inside an accordion panel, renders on the server, and the check
   can return the Flight output.

Every error names the example, the component and the cause. The component is
named by the public names the example imports from `@pathableai/react`, not
the built package's local (possibly minified) names: the detected name when it
is one of the imported names; otherwise the single imported name; with several
imported names, `A or B (detected)`; with none, the detected name or
`the example`. For example
`thing/state.jsx: Counter: 'use client' directive in dist/counter.js` or
`thing/state.jsx: Counter: useState is not a function`. With no React examples
the check passes and says `no React examples; nothing to check`; with examples
and no built package it fails and names `pnpm --filter @pathableai/react build`.

Run it locally after building both packages:

```sh
pnpm --filter @pathableai/styles build
pnpm --filter @pathableai/react build
pnpm --filter @pathableai/harness check:react-server
```

CI Full runs it in the `react-parity` job, and a failure fails that job.
`CI result` requires the job, so the check is required. The harness tests use
fake built packages, so they need no React build.

### The CSS coverage check

`pnpm --filter @pathableai/harness check:react-css`
(`harness/react-css.mjs`) proves the root stylesheet
`@pathableai/react/styles.css` brings in every component's CSS in the order of
the `@pathableai/styles` CSS manifest, and that no component imports any. Like
the other React checks it is not part of the `check` aggregate.

It renders every example as the parity check does and uses the CSS imports and
module import graph that check records. A component's CSS is every `.css` file
reachable from the module that defines it, inside `@pathableai/react`, so a
component importing another module brings that module's CSS. Each file is
classified by the manifest. An example's needed files are the owners of its
`pathable-*` classes, closed over the manifest's `requires`. The check fails,
naming the component or the stylesheet and the file, when:

- a component imports a per-component file:
  `Button: imports button.css; component CSS comes only from the root stylesheet`;
- the root stylesheet does not import `base.css`, every component module in
  manifest order and `utilities.css`, each once and nothing else:
  `styles.css: does not import @pathableai/styles/css/button.css`;
- a file an example needs is not imported by the root stylesheet:
  `thing/state.jsx: Button: button.css is needed by pathable-button but the root stylesheet does not import it`;
- a component imports base or utility CSS, which only the root stylesheet
  carries:
  `Button: imports base.css; base and utility CSS come only from the root stylesheet`.

The internal stylesheet `dist/internal/<slug>.css` of a page whose styles
implementation is internal is the one styles CSS a component imports. An
example needs it exactly when its output renders a class the stylesheet
defines: the check fails when none of the components the example uses imports
it, and when a component imports one none of its examples need. Any other CSS
file outside the styles manifest fails. Examples that fail to render
are skipped and left to the parity check, and the check says so. With no React examples the check passes and says
`no React examples; nothing to check`; with examples and no built package it
fails and names `pnpm --filter @pathableai/react build`.

Run it locally after building both packages:

```sh
pnpm --filter @pathableai/styles build
pnpm --filter @pathableai/react build
pnpm --filter @pathableai/harness check:react-css
```

CI Full runs it in the `react-parity` job, and a failure fails that job.
`CI result` requires the job, so the check is required. The harness tests use
fake built packages, so they need no build.
