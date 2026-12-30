import { assert, it } from '@effect/vitest'

import {
  isStaticPublic,
  linkProblems,
  parseFrontMatter,
  readPages,
  type Page,
} from '../index.ts'

const template = readPages().find((page) => isStaticPublic(page, 'styles'))
assert.ok(template, 'a page that is static and public in styles')
const templateFront = template.markdown.slice(
  0,
  template.markdown.length - template.body.length,
)

/** A page with valid front matter (a real page's, under the slug) and `text` as body. */
const make = (slug: string, text: string, frontMatter?: string): Page => {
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
const messages = async (...pages: ReadonlyArray<Page>) =>
  (await linkProblems(pages)).map(
    (problem) => `${problem.file}: ${problem.message}`,
  )

it('a link to a missing page is a problem', async () => {
  const found = await messages(make('a', '[x](c.md)'), b)
  assert.strictEqual(found.length, 1)
  assert.match(String(found[0]), /^a\.md: .*c\.md/)
})

it('a missing anchor in another page is a problem', async () => {
  const found = await messages(make('a', '[x](b.md#nope)'), b)
  assert.strictEqual(found.length, 1)
  assert.match(String(found[0]), /nope/)
})

it('a missing anchor in the same page is a problem', async () => {
  const found = await messages(make('a', '[x](#zzz)'), b)
  assert.strictEqual(found.length, 1)
  assert.match(String(found[0]), /zzz/)
})

it('a link that leaves the pages folder is a problem', async () => {
  for (const url of ['../x.md', '/x.md']) {
    const found = await messages(make('a', `[x](${url})`), b)
    assert.ok(
      found.some((line) => line.includes('leaves the pages folder')),
      url,
    )
  }
})

it('a URL that resolves outside the pages folder is a problem', async () => {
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

it('a URL that stays in the folder does not leave it', async () => {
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

it('external links are ignored', async () => {
  const found = await messages(
    make('a', '[x](https://example.com/nope) [y](mailto:a@b.c)'),
    b,
  )
  assert.deepStrictEqual(found, [])
})

it('valid links between pages, with and without an anchor, are fine', async () => {
  const found = await messages(
    make('a', '[x](b.md) [y](b.md#target-heading) [z](#a)'),
    b,
  )
  assert.deepStrictEqual(found, [])
})

it('a page with front-matter problems has no link problems reported', async () => {
  const broken = make('a', '[x](c.md)', '---\nname: a\n---\n')
  assert.deepStrictEqual(await messages(broken, b), [])
})

it('every current page has no link problem', async () => {
  assert.deepStrictEqual(await linkProblems(readPages()), [])
})
