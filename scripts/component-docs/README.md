# @pathableai/component-docs

Gathers what `@pathableai/component-pages` renders from (the source pages, the
HTML fixtures and the React examples) and writes it where the caller says. It
is also the shared home of a few pure modules the harness and the styles
checks use.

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
  `index.md` and for react, `*.mdx` and `*.stories.ts` for storybook) and that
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
caller's arguments and current folder. A bad command line fails with a
`usage: cli.mjs` message.

## Shared exports

- `./claims-declaration`: the accessibility claims declaration rules and
  `TEXT_ENTRY_FIELD`.
- `./css-imports`: the load hooks that record CSS imports of the built React
  package.
- `./css-modules`: `classesIn`, `classOwners` and `modulesFor`.
- `./react-props`: `resolveTypesEntry`, the types entry of `@pathableai/react`
  resolved from a given folder.
- `./react-render`: compile, import and render a React example to static
  markup.
- `./sources`: reads fixtures and the React coverage.
- `./utilities`: the utility-class rules.
- `./write`: gathering and writing for the targets.
