# Effect conventions

These are the conventions for Effect code in this repository. They state only
what this repository decides on top of the four skills of the `effect` plugin
from the `pathable` marketplace, which this repository enables in
[`.claude/settings.json`](../.claude/settings.json). Read those skills for
everything else. Agents other than Claude Code can read the skills as files in
the plugin's source,
[`plugins/effect/skills/`](https://github.com/PathableAI-org/agent-plugins/tree/fb08728d9245ec36add26d4db5fbd93efd99cbd4/plugins/effect/skills)
in the agent-plugins marketplace, at the commit the settings pin.

## Scope

These conventions apply to all Effect code in the repository: the repository
tooling in [`packages/tooling/`](../packages/tooling/) and the Effect UI
package alike ([`GLOSSARY.md`](../GLOSSARY.md#package-scope)).

## Effect v4 only

All Effect code uses Effect v4, at the version the workspace catalog in
[`pnpm-workspace.yaml`](../pnpm-workspace.yaml) installs. Check every API
against the installed version with the `effect-lookup` skill first, before you
write or judge code that uses it. Never use a v3 pattern from memory.

## Arguments

Every tooling program defines its command and its arguments with
`effect/cli`. A Claude Code hook program, which takes no arguments and reads
its input from stdin, does not define an `effect/cli` command.

## Tests

Test Effect code with `@effect/vitest` and test layers that provide each
service. Never mock a module that provides an Effect service.

## Lint and format

Effect code is checked by the repository's existing ESLint and Prettier
configuration, like any other code. The rule against
[check suppressions](../AGENTS.md#no-check-suppressions) applies to it:
`@effect-diagnostics` and `@effect-diagnostics-next-line` comments are
suppressions, so never add one.

## Which skill for which work

Load `effect-lookup` first for any work on Effect code, then the skill the
work needs:

| Work                                                       | Skills                                                                                                           |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Writing or changing Effect code                            | `effect-lookup`, then `effect-v4`                                                                                |
| Defining or changing a Schema, or decoding untrusted input | `effect-lookup`, then `effect-schema`                                                                            |
| Writing or fixing tests of Effect code                     | `effect-lookup`, then `effect-testing`                                                                           |
| Reviewing Effect code                                      | `effect-lookup` and `effect-v4`, plus `effect-schema` or `effect-testing` when the diff touches schemas or tests |

## Precedence

This document and a package's own contributor guidance win over the skills.
The skills win over memory.

## Where later conventions go

A general Effect rule for the whole repository goes in this document. A rule
for one package goes in that package's own contributor guidance, its
`AGENTS.md`, which links here.
