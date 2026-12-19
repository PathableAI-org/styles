# Bundler smoke builds

This page describes the check that builds small applications with Vite and
webpack against the packed `@pathableai/react` and `@pathableai/styles`
packages, and what it asserts about the CSS those builds emit. It lives in
`apps/bundler-smoke/`, a private workspace package named
`@pathable/bundler-smoke`.

## What the check builds

Each run packs both workspace packages, so they must already be built. It
creates a temporary application outside the repository, so resolution cannot
fall back to the repository's `node_modules`, and installs the two tarballs
into it with `react` and `react-dom` at the version the workspace uses. The
installed React package depends on `@pathableai/styles` by version range, so
the install forces that dependency to the packed styles tarball. The
temporary directory is removed when the run ends, including when it fails.

The applications are framework-free ES modules, with no JSX and no Babel:

- `src/text-input.js` imports `@pathableai/react/styles.css`, imports
  `TextInput` from `@pathableai/react` and renders it with `react-dom/client`,
  so the component is used.
- `src/empty.js` imports nothing from either package.

Both entries are built with Vite (`build()` with `configFile: false`) and with
webpack (`mini-css-extract-plugin` and `css-loader`) in production mode.
Webpack keeps `optimization.sideEffects` on, so it prunes by the packages'
`sideEffects` fields as a consumer's build would. CSS minification is off,
because the check identifies files by their rules. Which files ship is a
decision about the module graph, which minification does not change.

## What it asserts

The check parses every module file listed in the packed styles
`dist/css/manifest.json` into rule keys: the chain of enclosing at-rules plus
the whitespace-normalised selector. Declarations are ignored, because bundlers
rewrite `url()`. A file's unique keys are the keys no other manifest file has.
In the emitted CSS a file is present when all its unique keys are present and
absent when none are. A partial match fails and names the file. An expected
file with no unique keys fails as one that cannot be identified.

For each bundler:

- The Text input application ships exactly `base.css`, `utilities.css` and
  Text input's ten module files: `shared-form-control.css`,
  `shared-form-control-box.css`, `shared-input.css`, `input.css`,
  `input-prefix-suffix.css`, `textarea.css`, `label.css`, `hint.css`,
  `error-message.css` and `form-group.css`. These are the seven files the
  parent epic (#915, V-004 and V-007) lists, the two shared
  form-control files, and the Input prefix and suffix file that `TextInput`
  imports for its `prefix` and `suffix` props (#811).
- The application importing nothing ships no component module file. The base
  and utility files are not component rules.
- The root stylesheet resolves from the packed tarball:
  `@pathableai/react/styles.css` is among the resolved modules, and every
  resolved `@pathableai/*` file lies inside the temporary application.

Every failure names the bundler, the application and the file, and the check
lists all of them before it exits non-zero.

## Mutation tests

`smoke.test.mjs` uses `node:test`. Each test unpacks one tarball, changes it,
packs it again and runs the check against the result:

- Control: a planted `dist/components/Planted.js` imports `card.css` and is
  re-exported from `dist/index.js` with `sideEffects` untouched. The check
  passes in both bundlers, which shows pruning is real.
- The same plant with `sideEffects` removed from the React manifest fails,
  because the card CSS ships in both bundlers.
- A planted `dist/planted.js` imports `card.css`, is imported by
  `dist/index.js`, and is listed with `dist/index.js` in `sideEffects`. The
  card CSS ships in both bundlers and the check fails.
- A styles manifest with `"sideEffects": false` fails, because webpack drops
  Text input's component CSS.

## Running it locally

Build both packages first, then run the check and the tests from the
repository root:

```sh
pnpm --filter @pathableai/styles build
pnpm --filter @pathableai/react build
pnpm --filter @pathable/bundler-smoke check
pnpm --filter @pathable/bundler-smoke test
```

## In CI

The `Bundler smoke builds` job in `.github/workflows/ci-full.yml` builds styles
and React, then runs the check and the tests. It runs when the change filter
`bundler_smoke` matches: the React and styles packages, `apps/bundler-smoke/`,
`scripts/packed-packages.mjs`, the root `package.json`, `pnpm-lock.yaml`,
`pnpm-workspace.yaml`, the setup action, the Node version file
(`.node-version`) and the workflow itself. The
`ci-result` job gates on it, so a failure blocks the merge.

Demonstration change for #1523 V-004: never merged.
