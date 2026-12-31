/** The expected failures of the `component-docs` program. */

import { Schema } from 'effect'

import { thrownMessage } from './thrown.ts'

/**
 * The arguments are not a command the program runs. The message names
 * `cli.mjs`, the program's earlier file name, so that the output is unchanged.
 */
export class UsageError extends Schema.TaggedError<UsageError>()('UsageError', {
  targets: Schema.Array(Schema.String),
  argv: Schema.Array(Schema.String),
}) {
  override get message(): string {
    return `usage: cli.mjs <${this.targets.join('|')}> --out <dir> [--manifest <specifier>] [--cache <dir>]; received "${this.argv.join(' ')}"`
  }
}

/** The problems a thrown value lists, as ComponentDocsError does. */
const Listed = Schema.Struct({ problems: Schema.Array(Schema.String) })
const isListed = Schema.is(Listed)

/** A step of the generator failed: gathering, rendering, writing or checking. */
export class GenerationFailed extends Schema.TaggedError<GenerationFailed>()(
  'GenerationFailed',
  { cause: Schema.Defect() },
) {
  override get message(): string {
    return thrownMessage(this.cause)
  }

  /** The lines to report: one for each problem, or the message alone. */
  get problems(): ReadonlyArray<string> {
    return isListed(this.cause) ? this.cause.problems : [this.message]
  }
}
