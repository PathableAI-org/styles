# Harness agent instructions

Read [README.md](README.md) first. These rules apply to code in `harness/`.

- Read fixtures only through `readFixtures` from `@pathableai/fixtures`. A
  command takes `--fixtures <dir>` and passes it as `dir`; no environment
  variable names a fixtures folder.
- Read compiled CSS only through the published `@pathableai/styles` subpaths
  (`@pathableai/styles`, `@pathableai/styles/utilities`,
  `@pathableai/styles/css/<file>`), located by `css.mjs`; never through
  `@pathableai/styles/dist/*` or a path into a repository workspace folder.
- A check that moves keeps its messages.
- Add an `exports` subpath only for a module another workspace imports.
- `page.html` is private: reach it only through the page renderer in
  `modules.mjs`.
