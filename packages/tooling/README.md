# @pathableai/tooling

Private repository tooling services written on [Effect](https://effect.website)
v4. Node runs the TypeScript source directly by stripping types, so there is no
build step: use only erasable syntax and import with `.ts` extensions.

The package depends on no other workspace and holds no repository path or
project rule. Callers pass in the paths and schemas.

## `@pathableai/tooling/markdown`

The `Markdown` service reads Markdown that opens with a YAML front-matter
mapping.

- `parse(text)` returns `{ frontMatter, body }`, with line endings normalised to
  LF.
- `decodeFrontMatter(text, schema)` also decodes the front matter with an Effect
  `Schema`.
- `read(path)` reads a file and parses it.

Each failure is a tagged error. `Markdown.layer` reads from disk,
`Markdown.layerTest(files)` reads from a map of path to text, and
`Markdown.layerNoDeps` uses the `FileSystem` you provide.

## Scripts

- `pnpm --filter @pathableai/tooling test`
- `pnpm --filter @pathableai/tooling typecheck`, which runs TypeScript and the
  Effect language service's diagnostics
