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
- `parseTree(text, { frontMatter })` returns the syntax tree (mdast root) of the
  text as given, with positions into it and line endings unchanged; a leading
  byte order mark is not counted. YAML front matter is a `yaml` node, unless
  `frontMatter` is `false`.
- `parseDocument(text)` returns `{ document, body }`, the front matter as a
  `yaml` `Document`, which keeps comments. It splits as `parse` does and fails
  with `FrontMatterMissing` when there is no front matter.

Each failure is a tagged error. `Markdown.layer` reads from disk,
`Markdown.layerTest(files)` reads from a map of path to text, and
`Markdown.layerNoDeps` uses the `FileSystem` you provide.

## `@pathableai/tooling/git`

The `Git` service runs `git` in a directory you pass in.

- `run(cwd, args)` returns stdout unchanged.
- `lines(cwd, args)` returns stdout split into lines.
- `capture(cwd, args, { input, timeout })` returns stdout as bytes, stderr and
  the exit code; a code other than 0 is not a failure. `input` is written to
  stdin, and without it stdin is not read. A command still running after
  `timeout` is stopped and fails with `GitTimeoutError`.

The directory alone decides the repository: `GIT_DIR`, `GIT_WORK_TREE`,
`GIT_COMMON_DIR`, `GIT_INDEX_FILE` and `GIT_OBJECT_DIRECTORY` are not passed on,
even inside a Git hook.

A failure is `GitProcessError` when `git` cannot be run and `GitCommandError`,
with the exit code and stderr, when `run` or `lines` sees a code other than 0.
`Git.layer` runs the installed `git` through its own small spawner on
`node:child_process`, so a hook does not load `@effect/platform-node`. That
spawner runs one command with piped output, whose stdin is a stream or else
empty, and fails anything else with a `BadArgument` `PlatformError`.
`Git.layerTest(responses)` answers from a
map of space-joined arguments to stdout or a failed exit, and `Git.layerNoDeps`
uses the `ChildProcessSpawner` you provide.

## `@pathableai/tooling/github-cli`

The `GitHubCli` service calls the GitHub API through `gh`, with the
authentication `gh` already has.

- `api(path, schema, { method, fields })` runs `gh api` and decodes the JSON it
  prints with an Effect `Schema`. Fields are sent as strings. `gh` sends `GET`,
  or `POST` when there are fields. When `gh` prints nothing, as for 204 No
  Content, the schema decodes `undefined`, so use `Schema.Void`.

A failure is `GitHubCliProcessError`, `GitHubCliCommandError`,
`GitHubCliInvalidJson` or `GitHubCliDecodeError`. `GitHubCli.layer` runs the
installed `gh`, `GitHubCli.layerTest(responses)` answers from a map such as
`'api repos/o/r'` to stdout or a failed exit, and `GitHubCli.layerNoDeps` uses
the `ChildProcessSpawner` you provide.

## `@pathableai/tooling/claude-code-hook`

What a Claude Code command hook for `PreToolUse`, `PostToolUse` or
`PostToolUseFailure` needs.

- `readHookEvent` decodes the input with the `HookEvent` schema, and
  `readHookJson` only parses it.
- `runHook(decide)` answers with the decision: `pass`, `ask(reason)`,
  `allow(reason)`, `deny(reason)` or `block(reason)`.

A failure is `HookInputInvalidJson` or `HookInputDecodeError`.
`HookStreams.layer(input)` writes to this process's streams, given the standard
input the caller read, and `HookStreams.layerTest(input)` records the output for
`HookStreamsTest`.

## `@pathableai/tooling/packed-package`

The `PackedPackage` service packs a workspace package and reads what the tarball
holds.

- `pack(cwd, packageName, destination)` runs `pnpm pack` for the package in
  `cwd` and returns the path of its one tarball in `destination`. None or
  several is a failure.
- `extract(tarball, destination)` unpacks the files and folders of a gzipped
  ustar archive, without a system `tar`, and returns `<destination>/package`. An
  absolute path or a `..` segment fails with `UnsafeArchivePath` before that
  entry is written.
- `readManifest(packageDir, schema)` decodes `package.json` with an Effect
  `Schema`.

Each failure is a tagged error. `PackedPackage.layer` runs the installed `pnpm`
and uses the disk. `PackedPackage.layerTest({ files, pnpm })` holds files in
memory, which `PackedPackageFiles` shows, and answers `pnpm` from a map of
space-joined arguments. `PackedPackage.layerNoDeps` uses the
`ChildProcessSpawner` and `FileSystem` you provide.

## Scripts

- `pnpm --filter @pathableai/tooling test`
- `pnpm --filter @pathableai/tooling typecheck`, which runs TypeScript and the
  Effect language service's diagnostics
