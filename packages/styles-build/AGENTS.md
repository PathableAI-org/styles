# Styles build agent instructions

Read [README.md](README.md) first. This private workspace holds the programs
that check the source of `@pathableai/styles`, and their project rules, as
TypeScript on Effect v4. Follow the
[tooling conventions](../tooling/AGENTS.md) and the
[Effect conventions](../../.agents/effect.md).

- **Programs at the edge, rules pure.** A rule is a plain typed function that
  takes text and returns problems. Only a program reads files, prints or fails.
- **One bin.** Every program is a subcommand of `styles-build` in
  [`src/cli.ts`](src/cli.ts), the only entry point that runs an effect. The
  package exports nothing else.
- **Same interface.** The scripts of `@pathableai/styles`, and the jobs that
  call them, depend on each program's exit codes and output. Do not change them
  as a side effect of another change.
- **No dependency on `@pathableai/styles`.** That package depends on this one.
  A program works on the folder it runs in. No generic service belongs here:
  that goes in `@pathableai/tooling`, which holds no project rule.
