import { describe, expectTypeOf, it } from 'vitest'
import type { LanguageSelectorProps } from '../LanguageSelector'

type Languages = Pick<LanguageSelectorProps, 'languages'>

describe('LanguageSelectorProps types', () => {
  it('accepts an uncontrolled, a controlled and an unset state', () => {
    expectTypeOf<
      Languages & { defaultExpanded: true }
    >().toExtend<LanguageSelectorProps>()
    expectTypeOf<
      Languages & {
        expanded: false
        onExpandedChange: (expanded: boolean) => void
      }
    >().toExtend<LanguageSelectorProps>()
    expectTypeOf<
      Languages & { label: 'Idiomas'; listId: 'a' }
    >().toExtend<LanguageSelectorProps>()
  })

  it('refuses expanded together with defaultExpanded', () => {
    expectTypeOf<
      Languages & {
        expanded: true
        onExpandedChange: (expanded: boolean) => void
        defaultExpanded: true
      }
    >().not.toExtend<LanguageSelectorProps>()
  })

  it('refuses the attributes the selector generates', () => {
    expectTypeOf<
      Languages & { 'aria-expanded': true }
    >().not.toExtend<LanguageSelectorProps>()
    expectTypeOf<
      Languages & { 'aria-controls': 'a' }
    >().not.toExtend<LanguageSelectorProps>()
    expectTypeOf<
      Languages & { hidden: true }
    >().not.toExtend<LanguageSelectorProps>()
  })
})
