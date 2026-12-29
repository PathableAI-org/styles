/** Types for the plain JavaScript module scripts/component-docs/css-modules.mjs, as far as the root scripts use it. */
declare module '@pathableai/component-docs/css-modules' {
  /** Every class in a `class` attribute of an element in the markup. */
  export const classesIn: (html: string) => Set<string>
  /**
   * The module names a fixture needs, in manifest order: the owners of its
   * `pathable-*` classes, closed over `requires`, plus `base` and `utilities`.
   */
  export const modulesFor: (
    html: string,
    manifest: {
      readonly modules: ReadonlyArray<{
        readonly name: string
        readonly classes: ReadonlyArray<string>
        readonly requires: ReadonlyArray<string>
      }>
    },
  ) => Array<string>
}
