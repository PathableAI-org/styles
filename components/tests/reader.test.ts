// Tests of the component pages reader.

import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterAll, assert, it } from '@effect/vitest'

import {
  parseFrontMatter,
  parseFrontMatterDocument,
  readEntryPoint,
  readPages,
  readPagesAt,
  readReactSources,
} from '../index.ts'

const scratch = mkdtempSync(join(tmpdir(), 'component-pages-'))
afterAll(() => rmSync(scratch, { recursive: true, force: true }))

const git = (repo: string, ...args: ReadonlyArray<string>) =>
  execFileSync(
    'git',
    [
      '-c',
      'user.name=t',
      '-c',
      'user.email=t@example.com',
      '-c',
      'commit.gpgsign=false',
      ...args,
    ],
    { cwd: repo, encoding: 'utf8' },
  )

function commitRepo(name: string, files: Record<string, string>) {
  const repo = join(scratch, name)
  mkdirSync(repo, { recursive: true })
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(join(repo, path, '..'), { recursive: true })
    writeFileSync(join(repo, path), text)
  }
  git(repo, 'init', '-q')
  git(repo, 'add', '.')
  git(repo, 'commit', '-q', '-m', 'x')
  return repo
}

it('reads the pages of a directory and of a git ref', () => {
  const text = '---\nname: Widget\nkind: static\n---\n\n# Widget\n'
  const repo = commitRepo('repo', {
    'components/pages/widget.md': text,
    'components/README.md': '# Not a page\n',
  })
  const expected = [
    {
      file: 'widget.md',
      slug: 'widget',
      markdown: text,
      data: { name: 'Widget', kind: 'static' },
      body: '\n# Widget\n',
    },
  ]
  assert.deepStrictEqual(readPages(join(repo, 'components', 'pages')), expected)
  assert.deepStrictEqual(readPagesAt('HEAD', repo), expected)
})

it('front matter parsing and line endings', () => {
  const { data, body } = parseFrontMatter(
    '---\r\nkind: static\r\n---\r\nText\r\n',
  )
  assert.deepStrictEqual(data, { kind: 'static' })
  assert.strictEqual(body, 'Text\n')
  assert.strictEqual(
    parseFrontMatterDocument('---\n# note\nkind: static\n---\n').toString(),
    '# note\nkind: static\n',
  )
  assert.throws(() => parseFrontMatter('# none\n'), /missing or not closed/u)
})

it('the real pages, entry point and React sources read', () => {
  assert.ok(readPages().length > 0)
  assert.match(readEntryPoint(), /\S/u)
  const sources = Object.keys(readReactSources())
  assert.ok(sources.length > 0)
  assert.ok(sources.includes('class-name.md'))
  assert.ok(sources.every((file) => file.endsWith('.md')))
})
