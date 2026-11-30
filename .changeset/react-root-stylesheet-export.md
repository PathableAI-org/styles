---
'@pathableai/react': minor
---

Adds the `@pathableai/react/styles.css` root stylesheet, which loads the base
and utility CSS of the `@pathableai/styles` copy that `@pathableai/react`
resolves.

- Import it once in your application root. Each component brings in its own
  component CSS.
- Do not add your own `@pathableai/styles` dependency; the root stylesheet
  always matches the installed components.
- `@pathableai/react/package.json` is now exported, so tooling can locate the
  installed package.
- The package declares only `styles.css` as having side effects, so bundlers
  drop the modules and CSS of components you do not use.
