import assert from 'node:assert/strict'
import test from 'node:test'

import {
  isStaticPublic,
  linkProblems,
  parseFrontMatter,
  readPages,
} from '../index.mjs'

const template = readPages().find((page) => isStaticPublic(page, 'styles'))
const templateFront = template.markdown.slice(
  0,
  template.markdown.length - template.body.length,
)

/** A page with valid front matter (a real page's, under the slug) and `text` as body. */
const make = (slug, text, frontMatter) => {
  const markdown = `${
    frontMatter ?? templateFront.replace(/^slug:.*$/m, `slug: ${slug}`)
  }\n# ${slug}\n\n${text}\n`
  return {
    file: `${slug}.md`,
    slug,
    markdown,
    ...parseFrontMatter(markdown),
  }
}

const b = make('b', '## Target heading\n\nText.')
const messages = async (...pages) =>
  (await linkProblems(pages)).map(
    (problem) => `${problem.file}: ${problem.message}`,
  )

test('a link to a missing page is a problem', async () => {
  const found = await messages(make('a', '[x](c.md)'), b)
  assert.equal(found.length, 1)
  assert.match(found[0], /^a\.md: .*c\.md/)
})

test('a missing anchor in another page is a problem', async () => {
  const found = await messages(make('a', '[x](b.md#nope)'), b)
  assert.equal(found.length, 1)
  assert.match(found[0], /nope/)
})

test('a missing anchor in the same page is a problem', async () => {
  const found = await messages(make('a', '[x](#zzz)'), b)
  assert.equal(found.length, 1)
  assert.match(found[0], /zzz/)
})

test('a link that leaves the pages folder is a problem', async () => {
  for (const url of ['../x.md', '/x.md']) {
    const found = await messages(make('a', `[x](${url})`), b)
    assert.ok(
      found.some((line) => line.includes('leaves the pages folder')),
      url,
    )
  }
})

test('a URL that resolves outside the pages folder is a problem', async () => {
  for (const text of [
    '[x](./../x.md)',
    '[x](sub/../../x.md)',
    '[x](../x.md)',
    '[x](/x.md)',
    '![i](../img.png)',
  ]) {
    const found = await messages(make('a', text), b)
    assert.ok(
      found.some((line) => line.includes('leaves the pages folder')),
      text,
    )
  }
})

test('a URL that stays in the folder does not leave it', async () => {
  for (const text of [
    '[x](./b.md)',
    '[x](sub/../b.md)',
    '[x][r]\n\n[r]: b.md',
  ]) {
    const found = await messages(make('a', text), b)
    assert.ok(
      !found.some((line) => line.includes('leaves the pages folder')),
      text,
    )
  }
})

test('external links are ignored', async () => {
  const found = await messages(
    make('a', '[x](https://example.com/nope) [y](mailto:a@b.c)'),
    b,
  )
  assert.deepEqual(found, [])
})

test('valid links between pages, with and without an anchor, are fine', async () => {
  const found = await messages(
    make('a', '[x](b.md) [y](b.md#target-heading) [z](#a)'),
    b,
  )
  assert.deepEqual(found, [])
})

test('a page with front-matter problems has no link problems reported', async () => {
  const broken = make('a', '[x](c.md)', '---\nname: a\n---\n')
  assert.deepEqual(await messages(broken, b), [])
})

test('every current page has no link problem', async () => {
  assert.deepEqual(await linkProblems(readPages()), [])
})
