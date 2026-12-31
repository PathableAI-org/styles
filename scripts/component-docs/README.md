# @pathableai/component-docs

Gathers what `@pathableai/component-pages` renders from (the source pages, the
HTML fixtures and the React examples) and writes it where the caller says. It
is also the shared home of a few pure modules the harness and the styles
checks use. It depends on `@pathableai/behaviour-specification`, the leaf
workspace that parses behaviour specifications, and imports it to read the
behaviour specification of a React-only page.

## The `component-docs` bin

Run it from the package folder that needs the output; that folder is the
caller's package: its `package.json` gives the version and peer dependencies,
and `@pathableai/react` resolves from it.

```sh
component-docs <styles|react|storybook> --out <dir> [--manifest <specifier>] [--cache <dir>]
```

- `target`: `styles`, `react` or `storybook`.
- `--out <dir>` (required): the folder to write, resolved against the current
  folder. It must be a folder the target owns: each run deletes the files
  there that match the target's pattern (`*.md` for styles other than
  `index.md` and for react, `*.mdx`, `*.stories.ts` and `*.stories.tsx` for storybook) and that
  it does not produce. The react target also writes the className page
  `class-name.md` one level above `--out` and the entry point `SKILL.md` two
  levels above it.
- `--manifest <specifier>`: the CSS manifest as a module specifier, such as
  `@pathableai/styles/css/manifest.json`, resolved from the current folder.
  The styles and react targets need it.
- `--cache <dir>`: where the react target renders its examples (default
  `.cache/component-docs` in the current folder). Keep it outside
  `node_modules`.

The generator builds no path into another workspace: every path comes from the
caller's arguments and current folder. A bad command line, `--help` included,
prints a `usage: cli.mjs` message to standard error, exits 1 and writes
nothing. Any other failure prints one line for each problem and exits 1.

## Code

The code is TypeScript that Node runs from its source, with no build step.
Follow the [Effect conventions](../../.agents/effect.md) and the
[tooling conventions](../../packages/tooling/AGENTS.md).

- The exported functions are plain functions that return or throw, because
  JavaScript code calls them.
- [`cli.ts`](cli.ts) is the only Effect program here. It reaches the outside
  world through three services, each with a live and a test layer: `Sources`
  gathers a target's inputs, `OutputFolder` writes the files, and
  `TypeScriptProject` opens the TypeScript project the React props check reads.
  Its expected failures are the tagged errors of [`errors.ts`](errors.ts).
- `pnpm --filter @pathableai/component-docs test` runs the tests, which need no
  build. The root `pnpm typecheck:tooling` type-checks the code.

## Shared exports

- `./claims-declaration`: the accessibility claims declaration rules and
  `TEXT_ENTRY_FIELD`.
- `./css-imports`: the load hooks that record CSS imports of the built React
  package.
- `./css-modules`: `classesIn`, `classesInCss`, `attributeNamesIn`,
  `rootClassesIn`, `classOwners` and `modulesFor`.
- `./react-only`: `reactOnlyOutputProblems`, the output rule of a React-only
  page (public in React, internal in styles): its rendered output prints no
  Class column and names no internal class in a code panel. The guidance check
  and the component page check apply it.
- `./react-props`: `resolveTypesEntry`, the types entry of `@pathableai/react`
  resolved from a given folder.
- `./react-render`: compile, import and render a React example to static
  markup.
- `./sources`: reads fixtures and the React coverage.
- `./utilities`: the utility-class rules.
- `./write`: gathering and writing for the targets. For a React-only page the
  react and storybook targets also get `sources.behaviour`: the page's
  `<slug>.feature`, read through `behaviourSpecificationPaths` and
  `behaviourOf` (`@pathableai/behaviour-specification`), from the `pagesDir`
  option's folder (default: the source pages). No other page's specification is
  read.
