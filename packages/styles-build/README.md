# `@pathableai/styles-build`

A private workspace with the programs that build the CSS of
`@pathableai/styles` and check its source. It is written on Effect v4 and runs from its TypeScript
source. That package depends on this one.

## The bin

`styles-build <subcommand>` works on the folder it runs in, which is the styles
package. Arguments after the subcommand are ignored. A missing or unknown
subcommand prints the usage on standard error and exits 1.

A file that cannot be read prints one line on standard error and exits 1. The
one exception is the token lint's search for source files, which skips a folder
it cannot list and an entry it cannot inspect, such as a broken link.

### `build`

Writes the CSS, images and fonts the styles package ships. In order, it:

1. empties `dist`, `img`, `fonts` and `components`;
2. compiles the four public bundles to `dist/` with the `sass` command, which
   must be on `PATH`, as it is in a pnpm script;
3. copies the USWDS images the CSS names, the icon sprite and the sample image
   to `img/`;
4. removes the selectors that only `usa-` markup can match from the bundles;
5. compiles each `src/internal/_<name>.scss` to `dist/internal/`, removes its
   `usa-` selectors and inlines its icons;
6. cuts the CSS modules and their `manifest.json` from `dist/styles.css` into
   `dist/css/`;
7. copies the fonts to `fonts/`.

Each step prints what it did on standard output. The build stops at the first
failure and exits 1, except that a bundle `sass` cannot compile exits with the
code `sass` gave. It does not write `components/`: the styles package's own
`build` script runs the docs generator for that afterwards.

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

## The temporary export

`./css` holds the CSS reading that the JavaScript scripts of
`@pathableai/styles` share with these programs. It goes when those scripts
become programs of this workspace.

## Scripts

- `pnpm --filter @pathableai/styles-build test`
- `pnpm --filter @pathableai/styles-build test:css-modules`, the part that
  CI Full's fixture job runs through the styles package's script of that name
- `pnpm --filter @pathableai/styles-build typecheck`

The tests here use made-up files. In the repository root's `scripts/tests/`,
`styles-build.test.ts` runs the checks on the live source and
`utility-order.test.ts` tests the cascade layers of the CSS it compiles to,
since this workspace cannot declare the styles package.

The styles package runs the bin in `build`, `lint:tokens` and
`check:deviations`.
