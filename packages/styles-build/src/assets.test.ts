// Which images and fonts the build copies.

import { assert, describe, it } from '@effect/vitest'
import { Result } from 'effect'

import { fontPaths, imagePaths, UnsafeAssetPath } from './assets.ts'

const ROOT = '/styles/uswds'

describe('imagePaths', () => {
  it('takes each ../img/ URL without its query and fragment', () => {
    const css =
      'a{b:url("../img/a.svg?v=1")}c{d:url( ../img/b/c.png#x )}e{f:url("../img/./a.svg")}g{h:url(../fonts/f.woff2)}i{j:url(data:x)}'
    assert.deepStrictEqual(
      [...Result.getOrThrow(imagePaths(css, ROOT))],
      ['a.svg', 'b/c.png'],
    )
  })

  for (const url of [
    '../img/',
    '../img/..',
    '../img/../x.svg',
    '../img//etc/passwd',
  ]) {
    it(`fails on ${url}`, () => {
      const result = imagePaths(`a{b:url("${url}")}`, ROOT)
      if (Result.isSuccess(result)) assert.fail('expected UnsafeAssetPath')
      assert.instanceOf(result.failure, UnsafeAssetPath)
      assert.strictEqual(
        result.failure.message,
        `[copy-icons] Unsafe stylesheet image path: ${url}`,
      )
    })
  }
})

describe('fontPaths', () => {
  it('takes only the Roboto Mono files, relative to the font folder', () => {
    const css =
      'a{src:url(../fonts/roboto-mono/a.woff2)}b{src:url(../fonts/nunito/b.woff2)}'
    assert.deepStrictEqual(
      [...Result.getOrThrow(fontPaths(css, ROOT))],
      ['roboto-mono/a.woff2'],
    )
  })

  it('fails on a path out of the font folder', () => {
    const url = '../fonts/roboto-mono/../../x.woff2'
    const result = fontPaths(`a{src:url(${url})}`, ROOT)
    if (Result.isSuccess(result)) assert.fail('expected UnsafeAssetPath')
    assert.strictEqual(
      result.failure.message,
      `[copy-fonts] Unsafe stylesheet font path: ${url}`,
    )
  })
})
