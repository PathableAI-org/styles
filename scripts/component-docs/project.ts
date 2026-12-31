/**
 * The TypeScript project of the React props check: it resolves the types entry
 * of `@pathableai/react` and opens a checked program for an entry. The real one
 * reads the disk; the in-memory one reads only the files it is given, and the
 * compiler's own library files.
 */

import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'

import { REACT_PACKAGE } from '@pathableai/fixtures'
import { Context, Layer } from 'effect'
import ts from 'typescript'

/** What the props check asks of a TypeScript project. */
export interface ProjectHost {
  /** The types entry of `@pathableai/react` as the package folder resolves it. */
  readonly resolveTypesEntry: (folder: string) => string | undefined
  readonly fileExists: (path: string) => boolean
  /** A program over `entry` and what it imports. */
  readonly openProgram: (entry: string) => ts.Program
}

const resolution = {
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  module: ts.ModuleKind.ESNext,
}

const checking = {
  ...resolution,
  target: ts.ScriptTarget.ESNext,
  jsx: ts.JsxEmit.ReactJSX,
  skipLibCheck: true,
  strict: true,
  noEmit: true,
}

const resolveIn = (folder: string, host: ts.ModuleResolutionHost) =>
  ts.resolveModuleName(
    REACT_PACKAGE,
    join(folder, 'package.json'),
    resolution,
    host,
  ).resolvedModule?.resolvedFileName

/**
 * The types entry of `@pathableai/react` as the package folder `folder`
 * resolves it (by dependency or, in the package itself, by self-reference).
 */
export function resolveTypesEntry(folder: string): string | undefined {
  return resolveIn(folder, ts.sys)
}

/** The project on disk. */
export const realProject: ProjectHost = {
  resolveTypesEntry,
  fileExists: existsSync,
  openProgram: (entry) => ts.createProgram([entry], checking),
}

/** A project that holds the files of `files` (absolute path to text). */
export function memoryProject(
  files: Readonly<Record<string, string>>,
): ProjectHost {
  const contents = new Map(Object.entries(files))
  const libDir = dirname(ts.getDefaultLibFilePath(checking))
  const read = (path: string) =>
    contents.get(path) ??
    (dirname(path) === libDir ? ts.sys.readFile(path) : undefined)
  const fileExists = (path: string) => read(path) !== undefined
  const host: ts.CompilerHost = {
    fileExists,
    readFile: read,
    getSourceFile: (path, languageVersion) => {
      const text = read(path)
      return text === undefined
        ? undefined
        : ts.createSourceFile(path, text, languageVersion)
    },
    getDefaultLibFileName: ts.getDefaultLibFilePath,
    writeFile: () => undefined,
    getCurrentDirectory: () => '/',
    getCanonicalFileName: (path) => path,
    useCaseSensitiveFileNames: () => true,
    getNewLine: () => '\n',
  }
  return {
    resolveTypesEntry: (folder) => resolveIn(folder, host),
    fileExists,
    openProgram: (entry) => ts.createProgram([entry], checking, host),
  }
}

/** The TypeScript project the CLI checks the React props against. */
export class TypeScriptProject extends Context.Service<
  TypeScriptProject,
  ProjectHost
>()('@pathableai/component-docs/TypeScriptProject') {
  /** The project on disk. */
  static readonly layer = Layer.succeed(TypeScriptProject, realProject)

  /** A project that holds the files of `files` (absolute path to text). */
  static readonly layerTest = (files: Readonly<Record<string, string>>) =>
    Layer.succeed(TypeScriptProject, memoryProject(files))
}
