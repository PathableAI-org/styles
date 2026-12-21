import { describe, it, expect } from 'vitest'
import { stripGenerated } from '../generated-attributes'

describe('stripGenerated', () => {
  it('drops the named attributes and keeps the others', () => {
    expect(
      stripGenerated({ id: 'x', hidden: true, 'aria-expanded': 'true' }, [
        'hidden',
        'aria-expanded',
      ]),
    ).toEqual({ id: 'x' })
  })

  it('keeps everything when no name matches', () => {
    expect(stripGenerated({ id: 'x', title: 't' }, ['hidden'])).toEqual({
      id: 'x',
      title: 't',
    })
  })
})
