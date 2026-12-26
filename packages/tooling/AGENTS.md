# Tooling agent instructions

Read [README.md](README.md) first. These conventions apply to all code in
this workspace, which is written on Effect v4. Load the `effect-lookup` skill
before you write or review it, then `effect-v4`, `effect-schema` or
`effect-testing`, whichever the work needs.

- **Services with test layers.** Put each capability that touches the outside
  world, such as the file system, in a service. Give each service a live
  layer and a test layer, and test through the test layer.
- **Tagged errors.** Every expected failure is a tagged error that names what
  failed, never a thrown exception or a bare string.
- **Schema at every boundary.** Decode with an Effect `Schema` every value
  that enters from outside the program, such as arguments, files, environment
  and network replies, and encode with one every value that leaves it.
- **One runtime entry point.** Each program runs its effect once, at a single
  entry point that provides its layers. Nothing else runs an effect.
- **Output and logs apart.** Write the output a caller reads to standard
  output, and logs and diagnostics to standard error.

These conventions add to the repository-wide
[Effect conventions](../../.agents/effect.md).
