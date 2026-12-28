import { assert, describe, it } from '@effect/vitest'
import { Effect, FileSystem, Layer, Path, Sink, Stdio, Terminal } from 'effect'
import { ChildProcessSpawner } from 'effect/process'
import { TestConsole } from 'effect/testing'

import { program } from './accessibility-exceptions.ts'

// The services `effect/cli` asks for; the command uses none of them but the
// arguments.
const cliLayer = (args: ReadonlyArray<string>) =>
  Layer.mergeAll(
    Stdio.layerTest({
      args: Effect.succeed(args),
      stdout: () => Sink.drain,
      stderr: () => Sink.drain,
    }),
    FileSystem.layerNoop({}),
    Path.layer,
    Layer.succeed(
      Terminal.Terminal,
      Terminal.make({
        columns: Effect.succeed(80),
        rows: Effect.succeed(24),
        size: Effect.die('unused'),
        readInput: Effect.die('unused'),
        readLine: Effect.die('unused'),
        display: () => Effect.die('unused'),
      }),
    ),
    Layer.succeed(
      ChildProcessSpawner.ChildProcessSpawner,
      ChildProcessSpawner.make(() => Effect.die('unused')),
    ),
  )

// What the JavaScript reader this program replaced printed for every entry,
// without the final newline, which `Console.log` adds.
const everyEntry = [
  'Accessibility exceptions (5)',
  '- [ ] conversion-target styles/Components/Communication/Accordion :: color-contrast :: Accordion text uses the design-system semantic text token which passes 4.5:1; contrast work is tracked separately. Pre-existing, narrowed from catalog-wide exclusion. (issue: component-test-infra #a11y-contrast-accordion)',
  '- [ ] conversion-target styles/Foundations/Color/* :: color-contrast :: Foundations color stories intentionally render brand color swatches for documentation; swatch chips are not text content. Narrowed to the color swatch stories, not applied to components. (issue: component-test-infra #a11y-contrast-swatches)',
  '- [ ] conversion-target styles/Components/Navigation/Pagination :: list :: USWDS pagination uses a standard <ul> inside <nav aria-label="Pagination">; the nav label provides adequate context. Pre-existing USWDS pattern. (issue: component-test-infra #a11y-list-pagination)',
  '- [ ] conversion-target styles/Components/Navigation/Pagination :: presentation-role-conflict :: USWDS pagination uses role="presentation" + aria-label on the ellipsis element. Pre-existing USWDS code pattern. (issue: component-test-infra #a11y-presentation-pagination)',
  '- [ ] conversion-target styles/Components/Form/*ComboBox* :: select-name :: USWDS combo box uses a bare <select> that receives programmatic labeling via JS; in Storybook iframe without JS init no accessible name exists. Pre-existing. (issue: component-test-infra #a11y-selectname-combobox)',
].join('\n')

describe('accessibility exceptions reader', () => {
  it.effect.each([
    { name: 'no target', args: [], expected: everyEntry },
    { name: 'the target styles', args: ['styles'], expected: everyEntry },
    {
      name: 'a target with no entry',
      args: ['react'],
      expected: 'Accessibility exceptions (0)\n',
    },
    { name: 'an empty target', args: [''], expected: everyEntry },
  ])('prints the report for $name', ({ args, expected }) =>
    Effect.gen(function* () {
      yield* program.pipe(Effect.provide(cliLayer(args)))
      assert.deepStrictEqual(yield* TestConsole.logLines, [expected])
      assert.deepStrictEqual(yield* TestConsole.errorLines, [])
    }),
  )
})
