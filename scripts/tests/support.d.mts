/** Types for support.mjs, as far as the TypeScript tests use it. */

/** A throwaway Git repository on a work branch, with one commit on `main`. */
export function sampleRepo(branch?: string): {
  readonly commit: (
    message: string,
    files: Readonly<Record<string, string>>,
  ) => string
  readonly dir: string
  readonly git: (...args: ReadonlyArray<string>) => string
  readonly remove: () => void
}
