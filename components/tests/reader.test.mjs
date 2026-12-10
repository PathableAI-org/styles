// Tests of the component pages reader. Milestone "Component pages as their own
// workspace": these tests are removed when the milestone closes.

import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'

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

const unreadable = {
  'good.md': '---\nkind: static\n---\n',
  'missing.md': '# No front matter\n',
  'unclosed.md': '---\nkind: static\n\n# Never closed\n',
  'badyaml.md': '---\nkind: [static\n---\n',
  'list.md': '---\n- a\n- b\n---\n',
}

function assertNamesEveryUnreadablePage(error) {
  assert.match(error.message, /^Cannot read the front matter of 4 /u)
  for (const file of ['missing.md', 'unclosed.md', 'badyaml.md', 'list.md']) {
    assert.match(error.message, new RegExp(`^  ${file}: `, 'mu'))
  }
  assert.doesNotMatch(error.message, /good\.md/u)
  assert.match(error.message, /badyaml\.md: front matter is not valid YAML: /u)
  return true
}

test('Component pages as their own workspace (removed when the milestone closes): reads the pages of a directory and of a git ref', () => {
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

test('Component pages as their own workspace (removed when the milestone closes): a directory read throws one error naming every page with unreadable front matter; nothing outside the pages subfolder is read', () => {
  const root = join(scratch, 'unreadable')
  const dir = join(root, 'pages')
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(root, 'README.md'), '# Not a page\n')
  for (const [name, text] of Object.entries(unreadable)) {
    writeFileSync(join(dir, name), text)
  }
  assert.throws(() => readPages(dir), assertNamesEveryUnreadablePage)
})

test('Component pages as their own workspace (removed when the milestone closes): a ref read throws the same one error', () => {
  const files = { 'components/README.md': '# Not a page\n' }
  for (const [name, text] of Object.entries(unreadable)) {
    files[`components/pages/${name}`] = text
  }
  const repo = commitRepo('unreadable-ref', files)
  assert.throws(() => readPagesAt('HEAD', repo), assertNamesEveryUnreadablePage)
})

test('Component pages as their own workspace (removed when the milestone closes): a ref with no pages folder throws naming the ref', () => {
  const repo = commitRepo('no-pages', {
    'components/widget.md': '---\nkind: static\n---\n',
  })
  assert.throws(
    () => readPagesAt('HEAD', repo),
    /HEAD has no components\/pages\/ folder/u,
  )
})

test('Component pages as their own workspace (removed when the milestone closes): front matter parsing and line endings', () => {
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

test('Component pages as their own workspace (removed when the milestone closes): the real pages, entry point and React sources read', () => {
  assert.ok(readPages().length > 0)
  assert.match(readEntryPoint(), /\S/u)
  const sources = Object.keys(readReactSources())
  assert.ok(sources.length > 0)
  assert.ok(sources.includes('class-name.md'))
  assert.ok(sources.every((file) => file.endsWith('.md')))
})

test('Component pages as their own workspace (removed when the milestone closes): the exports map offers only the package root', () => {
  const manifest = JSON.parse(
    readFileSync(
      fileURLToPath(new URL('../package.json', import.meta.url)),
      'utf8',
    ),
  )
  assert.deepEqual(Object.keys(manifest.exports), ['.'])
  for (const sub of ['/index.mjs', '/pages/alert.md']) {
    assert.throws(
      () =>
        execFileSync(
          process.execPath,
          [
            '--input-type=module',
            '-e',
            `await import('@pathableai/component-pages${sub}')`,
          ],
          { cwd: fileURLToPath(new URL('..', import.meta.url)), stdio: 'pipe' },
        ),
      undefined,
      sub,
    )
  }
})

test('Component pages as their own workspace (removed when the milestone closes): the workspace declares no workspace dependency', () => {
  const manifest = JSON.parse(
    readFileSync(
      fileURLToPath(new URL('../package.json', import.meta.url)),
      'utf8',
    ),
  )
  for (const field of [
    'dependencies',
    'devDependencies',
    'peerDependencies',
    'optionalDependencies',
  ]) {
    for (const [name, range] of Object.entries(manifest[field] ?? {})) {
      assert.ok(
        !String(range).startsWith('workspace:') &&
          !name.startsWith('@pathableai/'),
        `${field} ${name} ${range}`,
      )
    }
  }
})
