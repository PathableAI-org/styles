/**
 * Integration tests: run the real checks on markup that must fail, so a
 * check that silently stops enforcing (a lost configuration, an accessibility
 * tree that no longer reports buttons) fails here. The contract and axe tests
 * need the built stylesheet: run `pnpm --filter @pathableai/styles build`.
 */

import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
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

import { readPages } from '@pathableai/component-pages'
import { readFixtures } from '@pathableai/fixtures'

import { problemsOf, renderSummary, runAxe } from './axe.mjs'
import { checkFolders } from './contract.mjs'

const root = mkdtempSync(join(tmpdir(), 'fixtures-test-'))
after(() => rmSync(root, { recursive: true, force: true }))

function fixture(folder, file, html) {
  mkdirSync(join(root, folder), { recursive: true })
  writeFileSync(join(root, folder, file), html)
}

test('the contract check fails a folder missing a variant fixture', async () => {
  fixture(
    'tag',
    'default.html',
    '<span class="pathable-tag pathable-tag__bogus">Text</span>\n',
  )
  const errors = await checkFolders(['tag'], root)
  assert.ok(
    errors.some((error) => /__bogus is not defined by any module/u.test(error)),
  )
  assert.ok(errors.some((error) => /size=big/u.test(error)))
})

test('the axe run reports duplicate button names from the browser', async () => {
  fixture(
    'axe-dup',
    'dup.html',
    [
      '<button type="button">View</button>',
      '<button type="button">View</button>',
      '<button type="button">View<span class="pathable-sr-only"> Case #1042</span></button>',
      '',
    ].join('\n'),
  )
  const report = await runAxe(['axe-dup'], root)
  assert.equal(report.results.length, 2)
  for (const result of report.results) {
    const unique = result.violations.find(
      (violation) => violation.id === 'fixtures-unique-control-name',
    )
    assert.ok(unique, `no unique-name violation at ${result.viewport}`)
    assert.deepEqual(
      unique.nodes.map((node) => node.target[0]),
      ['button "View"'],
    )
    assert.ok(result.passes > 0, 'axe ran no rules')
  }
})

test('an axe incomplete result fails the run and reaches the summary', async () => {
  fixture(
    'axe-incomplete',
    'gradient.html',
    '<p style="background: linear-gradient(#ffffff, #000000); color: #777777">Text over a gradient</p>\n',
  )
  const report = await runAxe(['axe-incomplete'], root)
  const incomplete = problemsOf(report).filter((p) => p.kind === 'incomplete')
  assert.ok(
    incomplete.some((p) => p.rule.id === 'color-contrast'),
    'expected an incomplete color-contrast result',
  )
  const summary = renderSummary(report)
  assert.match(summary, /incomplete result\(s\)/u)
  assert.match(summary, /\| incomplete \| color-contrast/u)
})

/** Runs a harness command against its own scratch fixtures folder. */
function runCommand(script, args, files, extraEnv = {}) {
  const scratch = mkdtempSync(join(tmpdir(), 'fixtures-cli-'))
  after(() => rmSync(scratch, { recursive: true, force: true }))
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(join(scratch, path, '..'), { recursive: true })
    writeFileSync(join(scratch, path), content)
  }
  const result = spawnSync(
    process.execPath,
    [join(import.meta.dirname, script), ...args, '--fixtures', scratch],
    {
      encoding: 'utf8',
      env: {
        ...process.env,
        GITHUB_STEP_SUMMARY: '',
        ...extraEnv,
      },
    },
  )
  return { ...result, scratch }
}

test('the axe command exits 1 on an incomplete result and writes it to the summary', () => {
  const summaryPath = join(
    mkdtempSync(join(tmpdir(), 'fixtures-summary-')),
    'summary.md',
  )
  after(() => rmSync(join(summaryPath, '..'), { recursive: true, force: true }))
  const { status, stdout, stderr } = runCommand(
    'axe.mjs',
    ['gradient'],
    {
      'gradient/text.html':
        '<p style="background: linear-gradient(#ffffff, #000000); color: #777777">Text over a gradient</p>\n',
    },
    { GITHUB_STEP_SUMMARY: summaryPath },
  )
  assert.equal(status, 1, stdout + stderr)
  assert.match(stdout, /0 violation\(s\), [1-9]\d* incomplete result\(s\)/u)
  assert.match(stderr, /incomplete color-contrast/u)
  assert.match(
    readFileSync(summaryPath, 'utf8'),
    /\| incomplete \| color-contrast/u,
  )
})

/** The errors that concern React examples, for a folder the test wrote. */
const reactErrors = (errors) =>
  errors.filter((error) => /\.jsx|React example/u.test(error))

const PUBLIC = new Set(['Tag'])
const EXAMPLE = `import { Tag } from '@pathableai/react'\n\n;<Tag>Text</Tag>\n`

test('the contract check accepts React examples that follow the rules', async () => {
  fixture('tag', 'default.html', '<span class="pathable-tag">Text</span>\n')
  fixture('tag', 'default.jsx', EXAMPLE)
  const errors = await checkFolders(['tag'], root, { publicExports: PUBLIC })
  assert.deepEqual(reactErrors(errors), [])
  assert.ok(
    errors.every((error) => !/component folders hold only/u.test(error)),
  )
})

test('the contract check fails a bad React example import', async () => {
  fixture('alert', 'default.html', '<div class="pathable-alert">Text</div>\n')
  fixture('alert', 'default.jsx', EXAMPLE)
  fixture('alert', 'nope.html', '<div class="pathable-alert">Other</div>\n')
  fixture(
    'alert',
    'nope.jsx',
    `import { Nope } from '@pathableai/react'\n;<Nope />\n`,
  )
  const errors = await checkFolders(['alert'], root, { publicExports: PUBLIC })
  assert.match(reactErrors(errors).join('\n'), /"Nope" is not a public export/u)
})

test('the contract check throws the reader error for a folder it cannot read', async () => {
  fixture('unread', 'default.html', '<p>Text</p>\n')
  fixture('unread', 'orphan.jsx', EXAMPLE)
  await assert.rejects(
    checkFolders(['unread'], root, { publicExports: PUBLIC }),
    /Cannot read 1 fixture\(s\):\n {2}unread\/orphan\.jsx: no matching orphan\.html fixture beside it/u,
  )
})

test('the contract check does not check coverage in a folder without examples', async () => {
  fixture('badge', 'default.html', '<span>Text</span>\n')
  const errors = await checkFolders(['badge'], root, { publicExports: PUBLIC })
  assert.deepEqual(reactErrors(errors), [])
})

test('the contract check reads the public exports only when an example exists', async () => {
  // No injected set and no examples: nothing is read, so no build is needed.
  fixture('plain', 'default.html', '<span>Text</span>\n')
  const errors = await checkFolders(['plain'], root)
  assert.deepEqual(reactErrors(errors), [])
})

test('a folder with any example needs one for every fixture', async () => {
  fixture('alert-cover', 'default.html', '<div>Text</div>\n')
  fixture('alert-cover', 'default.jsx', ';<div>Text</div>\n')
  fixture('alert-cover', 'other.html', '<div>Other</div>\n')
  const errors = await checkFolders(['alert-cover'], root, {
    publicExports: PUBLIC,
  })
  assert.match(
    errors.join('\n'),
    /alert-cover\/other\.html: no other\.jsx React example/u,
  )
})

/**
 * The contract check's React problems of a `tag` folder holding `files`, with
 * the tag page declaring the client-only states `states`.
 */
async function clientOnlyProblems(states, files) {
  const scratch = mkdtempSync(join(tmpdir(), 'fixtures-client-only-'))
  after(() => rmSync(scratch, { recursive: true, force: true }))
  mkdirSync(join(scratch, 'tag'))
  for (const file of files) {
    writeFileSync(
      join(scratch, 'tag', file),
      file.endsWith('.jsx')
        ? EXAMPLE
        : '<span class="pathable-tag">Text</span>\n',
    )
  }
  const pages = readPages().map((page) =>
    page.slug === 'tag'
      ? {
          ...page,
          data: {
            ...page.data,
            react: { ...page.data.react, 'client-only': states },
          },
        }
      : page,
  )
  const errors = await checkFolders(['tag'], scratch, {
    publicExports: PUBLIC,
    pages,
  })
  return errors.filter((error) =>
    /\.jsx|React example|client-only/u.test(error),
  )
}

test('the contract check accepts a declared client-only fixture with no example', async () => {
  const files = ['default.html', 'default.jsx', 'hydrated.html']
  assert.deepEqual(await clientOnlyProblems(['hydrated'], files), [])
  assert.match(
    (await clientOnlyProblems([], files)).join('\n'),
    /tag\/hydrated\.html: no hydrated\.jsx React example/u,
  )
})

test('the contract check fails a client-only state with no fixture or with an example', async () => {
  const files = ['default.html', 'default.jsx']
  assert.match(
    (await clientOnlyProblems(['gone'], files)).join('\n'),
    /react\.client-only names "gone", but there is no gone\.html fixture/u,
  )
  assert.match(
    (await clientOnlyProblems(['default'], files)).join('\n'),
    /tag\/default\.jsx: react\.client-only names "default"/u,
  )
})

test('the all-official-folders rule fails a static folder without examples', async () => {
  fixture(
    'button',
    'default.html',
    '<button class="pathable-button">Go</button>\n',
  )
  const errors = await checkFolders(['button'], root, {
    publicExports: PUBLIC,
  })
  assert.ok(errors.some((error) => /official component folder/u.test(error)))
})

test('the axe and modules checks ignore React examples', async () => {
  fixture('mixed', 'default.html', '<span>Text</span>\n')
  fixture('mixed', 'default.jsx', EXAMPLE)
  const [mixed] = readFixtures(root, { folders: ['mixed'] })
  assert.deepEqual([...mixed.fixtures.keys()], ['default'])
  assert.deepEqual([...mixed.examples.keys()], ['default'])
})

test('the axe check ignores React examples beside a valid fixture', async () => {
  fixture('axe-jsx', 'default.html', '<p>Text</p>\n')
  fixture('axe-jsx', 'default.jsx', 'this is not <valid\n')
  const report = await runAxe(['axe-jsx'], root)
  assert.equal(report.results.length, 2)
  assert.deepEqual(problemsOf(report), [])
  for (const result of report.results) {
    assert.ok(result.passes > 0, 'axe ran no rules')
  }
})
