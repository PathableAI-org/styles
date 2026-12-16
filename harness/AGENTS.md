# Harness agent instructions

Read [README.md](README.md) first. These rules apply to code in `harness/`.

- Read fixtures only through `readFixtures` from `@pathableai/fixtures`. A
  command takes `--fixtures <dir>` and passes it as `dir`; no environment
  variable names a fixtures folder.
- Read compiled CSS only through the published `@pathableai/styles` subpaths
  (`@pathableai/styles`, `@pathableai/styles/utilities`,
  `@pathableai/styles/css/<file>`), located by `css.mjs`; never through
  `@pathableai/styles/dist/*` or a path into a repository workspace folder
  such as `packages/styles`.
- The one exception is the installed package folder, which `css.mjs` finds
  through the exported `@pathableai/styles/package.json`. The page server
  serves it, as an application serving the installed package would, because
  the package's fonts have no export. The affected-components step compares
  it with the base build. The React CSS check reads the manifest of the
  package folder a React stylesheet import resolved to. `internalCssPath`
  reads `dist/internal/<slug>.css` through the package root, the documented
  exception for internal stylesheets, which have no export. Nothing else reads
  files from it.
- A check that moves keeps its messages.
- The harness is a leaf: no workspace depends on it; only root scripts and CI
  call it. A pure module that another workspace also needs (the
  utility-class rules, the claims declaration rules, the CSS module helpers,
  the React example rendering core) lives in `@pathableai/component-docs`,
  and the harness imports it from there by package name.
- Add an `exports` subpath only for a module another workspace imports.
- `page.html` is private: reach it only through the page renderer in
  `modules.mjs`.
