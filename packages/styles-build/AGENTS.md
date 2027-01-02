# Styles build agent instructions

Read [README.md](README.md) first. This private workspace holds the programs
that build the CSS of `@pathableai/styles` and check its source, and their
project rules, as TypeScript on Effect v4. Follow the
[tooling conventions](../tooling/AGENTS.md) and the
[Effect conventions](../../.agents/effect.md).

- **Programs at the edge, rules pure.** A rule or a CSS transformation is a
  plain typed function that takes text or parsed CSS and returns a value, a
  list of problems or a `Result`. Only a program reads files, runs Sass or
  prints.
- **One bin.** Every program is a subcommand of `styles-build` in
  [`src/cli.ts`](src/cli.ts), the only entry point that runs an effect.
- **One temporary export.** `./css` serves the scripts of `@pathableai/styles`
  that are still JavaScript. Add nothing to it, and remove it with the last of
  them.
- **Same interface.** The scripts of `@pathableai/styles`, and the jobs that
  call them, depend on each program's exit codes and output. Do not change them
  as a side effect of another change.
- **Same bytes.** The package ships what `build` writes, source maps included.
  A change that is not meant to alter the published CSS must leave every output
  file byte-identical.
- **No dependency on `@pathableai/styles`.** That package depends on this one.
  A program works on the folder it runs in. No generic service belongs here:
  that goes in `@pathableai/tooling`, which holds no project rule.
