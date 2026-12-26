import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { withoutTextTransform } from './walk.mjs'

/** A page that keeps the style tags added to it and not yet removed. */
function fakePage() {
  const styles = new Set()
  return {
    styles,
    addStyleTag: async ({ content }) => {
      const element = { content, remove: () => styles.delete(element) }
      styles.add(element)
      return { evaluate: async (run) => run(element) }
    },
  }
}

describe('withoutTextTransform', () => {
  it('reads with text-transform off, then removes the style', async () => {
    const page = fakePage()
    const read = await withoutTextTransform(page, async () =>
      [...page.styles].map(({ content }) => content).join(),
    )
    assert.match(read, /text-transform: none !important/)
    assert.equal(page.styles.size, 0)
  })

  it('removes the style when the read fails', async () => {
    const page = fakePage()
    await assert.rejects(
      withoutTextTransform(page, async () => {
        throw new Error('no tree')
      }),
      /no tree/,
    )
    assert.equal(page.styles.size, 0)
  })
})
