import { describe, expectTypeOf, it } from 'vitest'
import type { CardProps } from '../Card'

type Base = { heading: 'Intake'; headingLevel: 3; children: 'Body' }

describe('CardProps types', () => {
  it('accepts a heading with its level and a body', () => {
    expectTypeOf<Base>().toExtend<CardProps>()
  })

  it('accepts every value of each axis', () => {
    expectTypeOf<
      Base & {
        layout: 'flag'
        header: 'header-first'
        mediaSide: 'media-right'
      }
    >().toExtend<CardProps>()
    expectTypeOf<
      Base & { layout: 'default'; header: 'default'; mediaSide: 'default' }
    >().toExtend<CardProps>()
  })

  it('accepts media with a placement and its class names', () => {
    expectTypeOf<
      Base & {
        media: 'img'
        mediaPlacement: 'exdent'
        mediaClassName: 'x'
        imgClassName: 'y'
      }
    >().toExtend<CardProps>()
  })

  it('rejects the media-right side outside a flag card', () => {
    expectTypeOf<
      Base & { mediaSide: 'media-right' }
    >().not.toExtend<CardProps>()
    expectTypeOf<
      Base & { layout: 'default'; mediaSide: 'media-right' }
    >().not.toExtend<CardProps>()
  })

  it('rejects a media placement or media class without media', () => {
    expectTypeOf<Base & { mediaPlacement: 'inset' }>().not.toExtend<CardProps>()
    expectTypeOf<Base & { mediaClassName: 'x' }>().not.toExtend<CardProps>()
    expectTypeOf<Base & { imgClassName: 'x' }>().not.toExtend<CardProps>()
  })

  it('rejects invalid values', () => {
    expectTypeOf<Base & { layout: 'wide' }>().not.toExtend<CardProps>()
    expectTypeOf<Base & { header: 'last' }>().not.toExtend<CardProps>()
    expectTypeOf<
      Base & { media: 'img'; mediaPlacement: 'outset' }
    >().not.toExtend<CardProps>()
    expectTypeOf<
      Omit<Base, 'headingLevel'> & { headingLevel: 1 }
    >().not.toExtend<CardProps>()
  })

  it('requires a heading and a heading level', () => {
    expectTypeOf<Omit<Base, 'heading'>>().not.toExtend<CardProps>()
    expectTypeOf<Omit<Base, 'headingLevel'>>().not.toExtend<CardProps>()
  })
})
