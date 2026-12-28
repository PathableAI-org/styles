/** Types for the plain JavaScript module packages/behaviour-harness/oracle.mjs, as far as the root scripts use it. */
declare module '@pathableai/behaviour-harness/oracle' {
  export const oraclePaths: ReadonlyArray<{
    readonly pattern: string
    readonly kind: string
  }>
  export const matchesPattern: (path: string, pattern: string) => boolean
}
