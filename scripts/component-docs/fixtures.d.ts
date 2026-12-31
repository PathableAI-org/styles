/**
 * Types for the plain JavaScript workspace fixtures/, as far as this workspace
 * uses it. Each function is documented where it is defined, in fixtures/checks/.
 */
declare module '@pathableai/fixtures' {
  /** The records of one component folder, as the reader returns them. */
  export interface FixtureRecord {
    readonly folder: string
    readonly fixtures: Map<
      string,
      {
        readonly file: string
        readonly description: string | undefined
        readonly html: string
        readonly source: string
      }
    >
    readonly examples: Map<
      string,
      { readonly file: string; readonly source: string }
    >
  }
  export const readFixtures: (
    dir?: string,
    options?: { readonly folders?: ReadonlyArray<string> },
  ) => Array<FixtureRecord>
  export const REACT_PACKAGE: '@pathableai/react'
  export const parseReactExample: (source: string) => {
    errors: Array<string>
    imports: Array<string>
  }
  export const analyseReactExample: (source: string) => {
    errors: Array<string>
    imports: Array<string>
    file: import('typescript').SourceFile
    statement: import('typescript').ExpressionStatement | undefined
  }
  export const checkReactCoverage: (
    folder: string,
    htmlFiles: ReadonlyArray<string>,
    exampleFiles: ReadonlyArray<string>,
    clientOnly?: ReadonlyArray<string>,
  ) => Array<string>
  export const checkClientOnly: (
    folder: string,
    htmlFiles: ReadonlyArray<string>,
    exampleFiles: ReadonlyArray<string>,
    clientOnly: ReadonlyArray<string>,
  ) => Array<string>
  export const checkOfficialFolder: (
    folder: string,
    official: boolean,
    exampleFiles: ReadonlyArray<string>,
  ) => Array<string>
}
