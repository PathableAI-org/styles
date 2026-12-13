// Tests of the component pages reader.

import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'

import {
  parseFrontMatter,
  parseFrontMatterDocument,
  readEntryPoint,
  readPages,
  readPagesAt,
  readReactSources,
} from '../index.mjs'

const scratch = mkdtempSync(join(tmpdir(), 'component-pages-'))
after(() => rmSync(scratch, { recursive: true, force: true }))

const git = (repo, ...args) =>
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

function commitRepo(name, files) {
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

test('reads the pages of a directory and of a git ref', () => {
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
  assert.deepEqual(readPages(join(repo, 'components', 'pages')), expected)
  assert.deepEqual(readPagesAt('HEAD', repo), expected)
})

test('front matter parsing and line endings', () => {
  const { data, body } = parseFrontMatter(
    '---\r\nkind: static\r\n---\r\nText\r\n',
  )
  assert.deepEqual(data, { kind: 'static' })
  assert.equal(body, 'Text\n')
  assert.equal(
    parseFrontMatterDocument('---\n# note\nkind: static\n---\n').toString(),
    '# note\nkind: static\n',
  )
  assert.throws(() => parseFrontMatter('# none\n'), /missing or not closed/u)
})

test('the real pages, entry point and React sources read', () => {
  assert.ok(readPages().length > 0)
  assert.match(readEntryPoint(), /\S/u)
  const sources = Object.keys(readReactSources())
  assert.ok(sources.length > 0)
  assert.ok(sources.includes('class-name.md'))
  assert.ok(sources.every((file) => file.endsWith('.md')))
})
