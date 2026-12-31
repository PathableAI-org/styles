/**
 * The sources of a target as the CLI reads them: a service, so that a test can
 * give the program its pages and inputs.
 */

import {
  type Page,
  readEntryPoint,
  readPages,
} from '@pathableai/component-pages'
import { Context, Effect, Layer } from 'effect'

import { GenerationFailed } from './errors.ts'
import { coverageOf } from './sources.ts'
import { gatherTarget, type Target } from './write.ts'

/** What the CLI asks to have gathered. */
export interface GatherRequest {
  readonly target: Target
  readonly packageDir: string
  readonly manifest: string | undefined
  readonly cache: string
}

/** What a target renders from. */
export interface Gathered {
  readonly inputs: Awaited<ReturnType<typeof gatherTarget>>
  /** The pages and coverage of the props check; the react target only. */
  readonly react?:
    | {
        readonly pages: ReadonlyArray<Page>
        readonly coverage: ReadonlyMap<string, unknown>
      }
    | undefined
}

async function gatherSources({
  target,
  packageDir,
  manifest,
  cache,
}: GatherRequest): Promise<Gathered> {
  const react =
    target === 'react'
      ? { pages: readPages(), coverage: coverageOf() }
      : undefined
  // The react target's file map also holds the className page, the component
  // index and the entry point, above --out (keys that start with "../").
  const inputs = await gatherTarget(target, {
    packageDir,
    manifest,
    cache,
    ...react,
    ...(target === 'react' && {
      entryPoint: readEntryPoint(),
      classNamePage: true,
    }),
  })
  return { inputs, react }
}

/** Gathers what a target renders from. */
export class Sources extends Context.Service<
  Sources,
  {
    readonly gather: (
      request: GatherRequest,
    ) => Effect.Effect<Gathered, GenerationFailed>
  }
>()('@pathableai/component-docs/Sources') {
  /** Reads the pages, fixtures and build outputs on disk. */
  static readonly layer = Layer.succeed(Sources, {
    gather: (request) =>
      Effect.tryPromise({
        try: () => gatherSources(request),
        catch: (cause) => new GenerationFailed({ cause }),
      }),
  })

  /** Gives every request `gathered`. */
  static readonly layerTest = (gathered: Gathered) =>
    Layer.succeed(Sources, { gather: () => Effect.succeed(gathered) })
}
