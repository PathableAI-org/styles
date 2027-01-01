# `@pathableai/styles-build`

A private workspace with the programs that check the source of
`@pathableai/styles`. It is written on Effect v4 and runs from its TypeScript
source. That package depends on this one.

## The bin

`styles-build <subcommand>` works on the folder it runs in, which is the styles
package. Arguments after the subcommand are ignored. A missing or unknown
subcommand prints the usage on standard error and exits 1.

A file that cannot be read prints one line on standard error and exits 1. The
one exception is the token lint's search for source files, which skips a folder
it cannot list and an entry it cannot inspect, such as a broken link.

### `lint-tokens`

Checks that each `var(--*)` reference in the SCSS and story sources names a
defined custom property or has a fallback. It also checks that
`--pathable-color-*` is declared only in `_semantic.scss`.

Everything it finds goes to standard output. It exits 0 when every reference
resolves, and 1 with the problems when one does not.

### `check-deviations`

Checks the USWDS deviation registers against the SCSS. The registers are
described in [their README](../styles/deviations/README.md).

When they agree, it prints the number of deviations on standard output and
exits 0. Otherwise it prints each problem on standard error and exits 1. It
also exits 1 when there is no register file, or when `package.json` does not
give the USWDS version.

## Scripts

- `pnpm --filter @pathableai/styles-build test`
- `pnpm --filter @pathableai/styles-build typecheck`

The tests here use made-up files. The repository root's
`scripts/tests/styles-build.test.ts` runs the bin on the live source, since
this workspace cannot declare the styles package.

The styles package runs the bin as `lint:tokens` and `check:deviations`.
