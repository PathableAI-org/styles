/** Types for the plain JavaScript module harness/client-modules.mjs. */
declare module '@pathableai/harness/client-modules' {
  /**
   * The built modules of `@pathableai/react`, relative to its package root,
   * that may hold client code.
   */
  export const ALLOWED_CLIENT_MODULES: ReadonlyArray<string>
}
