import { describe, expectTypeOf, it } from 'vitest'
import type { ModalProps } from '../Modal'

type Base = {
  id: string
  openerLabel: string
  heading: string
  headingLevel: 2
  description: string
  actions: readonly [{ label: string }, ...{ label: string }[]]
}

describe('ModalProps types', () => {
  it('accepts either state mode', () => {
    expectTypeOf<Base>().toExtend<ModalProps>()
    expectTypeOf<Base & { defaultOpen: boolean }>().toExtend<ModalProps>()
    expectTypeOf<
      Base & { open: boolean; onOpenChange: (open: boolean) => void }
    >().toExtend<ModalProps>()
  })

  it('refuses an empty actions', () => {
    expectTypeOf<
      Omit<Base, 'actions'> & { actions: readonly [] }
    >().not.toExtend<ModalProps>()
  })

  it('refuses open with defaultOpen', () => {
    expectTypeOf<
      Base & { open: boolean; defaultOpen: boolean }
    >().not.toExtend<ModalProps>()
  })

  it('refuses each generated attribute', () => {
    expectTypeOf<Base & { role: string }>().not.toExtend<ModalProps>()
    expectTypeOf<Base & { 'aria-modal': boolean }>().not.toExtend<ModalProps>()
    expectTypeOf<
      Base & { 'aria-labelledby': string }
    >().not.toExtend<ModalProps>()
    expectTypeOf<
      Base & { 'aria-describedby': string }
    >().not.toExtend<ModalProps>()
    expectTypeOf<Base & { 'aria-label': string }>().not.toExtend<ModalProps>()
    expectTypeOf<
      Base & { 'data-force-action': string }
    >().not.toExtend<ModalProps>()
    expectTypeOf<Base & { hidden: boolean }>().not.toExtend<ModalProps>()
    expectTypeOf<Base & { children: string }>().not.toExtend<ModalProps>()
  })
})
