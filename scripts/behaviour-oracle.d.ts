/** Types for the plain JavaScript module packages/behaviour-harness/oracle.mjs, as far as the root scripts use it. */
declare module '@pathableai/behaviour-harness/oracle' {
  /**
   * The behaviour oracle's paths, each a pattern in the syntax of
   * `matchesPattern` with the kind of file it names.
   */
  export const oraclePaths: ReadonlyArray<{
    readonly pattern: string
    readonly kind: string
  }>
  /**
   * Whether a repository-relative path matches a pattern. A pattern ending in
   * `/` is a directory prefix; otherwise `**\/` matches any leading directories
   * and `*` any run of characters within one path segment.
   */
  export const matchesPattern: (path: string, pattern: string) => boolean
}
