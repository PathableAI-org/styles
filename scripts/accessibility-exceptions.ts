#!/usr/bin/env node
/**
 * Accessibility exception registry.
 *
 * Shared, reviewable record of narrow Axe exceptions. Constitution X forbids
 * broad catalog-wide rule disablement; any exception here is scoped to a
 * target, story, and single rule, with a rationale and a tracking reference.
 *
 * This is the Phase-1 conversion target for environment's existing catalog-wide
 * Axe exclusions in `apps/storybook/.storybook/preview.js`/`test-runner.js`. It
 * records where each broad exclusion should become a narrow story-level
 * exception during the ratchet, without broadening failures to make the refactor
 * pass. No automated aggregate here is labeled WCAG certification.
 *
 * Usage: node scripts/accessibility-exceptions.ts [target]
 */
import { fileURLToPath } from 'node:url'

import { NodeRuntime, NodeServices } from '@effect/platform-node'
import { Cause, Console, Effect, Layer, Logger, Option, Runtime } from 'effect'
import { Argument, CliConfig, CliOutput, Command } from 'effect/cli'

/**
 * The narrow Axe exceptions, each limited to one target, one story or story
 * pattern, and one rule. An entry with `enabled: false` is a conversion target.
 */
export const accessibilityExceptions = [
  {
    target: 'styles',
    story: 'Components/Communication/Accordion',
    rule: 'color-contrast',
    rationale:
      'Accordion text uses the design-system semantic text token which passes 4.5:1; contrast work is tracked separately. Pre-existing, narrowed from catalog-wide exclusion.',
    tracking: 'issue: component-test-infra #a11y-contrast-accordion',
    enabled: false,
  },
  {
    target: 'styles',
    story: 'Foundations/Color/*',
    rule: 'color-contrast',
    rationale:
      'Foundations color stories intentionally render brand color swatches for documentation; swatch chips are not text content. Narrowed to the color swatch stories, not applied to components.',
    tracking: 'issue: component-test-infra #a11y-contrast-swatches',
    enabled: false,
  },
  {
    target: 'styles',
    story: 'Components/Navigation/Pagination',
    rule: 'list',
    rationale:
      'USWDS pagination uses a standard <ul> inside <nav aria-label="Pagination">; the nav label provides adequate context. Pre-existing USWDS pattern.',
    tracking: 'issue: component-test-infra #a11y-list-pagination',
    enabled: false,
  },
  {
    target: 'styles',
    story: 'Components/Navigation/Pagination',
    rule: 'presentation-role-conflict',
    rationale:
      'USWDS pagination uses role="presentation" + aria-label on the ellipsis element. Pre-existing USWDS code pattern.',
    tracking: 'issue: component-test-infra #a11y-presentation-pagination',
    enabled: false,
  },
  {
    target: 'styles',
    story: 'Components/Form/*ComboBox*',
    rule: 'select-name',
    rationale:
      'USWDS combo box uses a bare <select> that receives programmatic labeling via JS; in Storybook iframe without JS init no accessible name exists. Pre-existing.',
    tracking: 'issue: component-test-infra #a11y-selectname-combobox',
    enabled: false,
  },
]

const command = Command.make(
  'accessibility-exceptions',
  { target: Argument.String('target').pipe(Argument.optional) },
  ({ target }) => {
    // An empty target selects every entry, like no target.
    const requestedTarget = Option.getOrUndefined(target)
    const list = requestedTarget
      ? accessibilityExceptions.filter((e) => e.target === requestedTarget)
      : accessibilityExceptions

    // `Console.log` adds the final newline, so an empty list ends in two.
    return Console.log(
      `Accessibility exceptions (${list.length})\n` +
        list
          .map((e) => {
            const status = e.enabled ? 'enabled' : 'conversion-target'
            return `- [${e.enabled ? 'x' : ' '}] ${status} ${e.target}/${e.story} :: ${e.rule} :: ${e.rationale} (${e.tracking})`
          })
          .join('\n'),
    )
  },
)

// No built-in flags such as `--help`: they would print something other than the
// report. A bad argument is reported on standard error alone.
const cli = Layer.mergeAll(
  CliConfig.layer({ builtIns: [] }),
  CliOutput.layerPresenter({
    present: (event) =>
      event._tag === 'InvalidInvocation'
        ? Console.error(event.errors.map((error) => error.message).join('\n'))
        : CliOutput.defaultPresenter.present(event),
  }),
)

/** The command run on the process arguments, before its services. */
export const program = Command.run(command, { version: '1.0.0' }).pipe(
  Effect.provide(cli),
)

// Errors that `effect/cli` has not already reported go to standard error.
const main = program.pipe(
  Effect.tapCause((cause) =>
    Runtime.getErrorReported(Cause.squash(cause))
      ? Effect.logError(cause)
      : Effect.void,
  ),
  Effect.provideService(Logger.LogToStderr, true),
)

// Not `import.meta.main`: the root's engines allow Node 24.0 and 24.1, which
// lack it, and there the program would print nothing and exit 0.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main.pipe(
    Effect.provide(NodeServices.layer),
    NodeRuntime.runMain({ disableErrorReporting: true }),
  )
}
