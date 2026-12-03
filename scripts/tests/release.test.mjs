import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, it } from 'node:test'

import { releaseLinks } from '../component-docs/entry-point.mjs'
import { attach, publish, staticSlugs } from '../release.mjs'

const root = join(import.meta.dirname, '../..')

const setup = () => {
  const dir = mkdtempSync(join(tmpdir(), 'release-'))
  const componentsDir = join(dir, 'components')
  mkdirSync(componentsDir)
  for (const slug of ['alpha', 'beta']) {
    writeFileSync(
      join(componentsDir, `${slug}.md`),
      '---\nname: X\nkind: static\n---\n# X\n',
    )
  }
  writeFileSync(join(componentsDir, 'tokens.md'), '---\nkind: tokens\n---\n')
  return { dir, componentsDir, reportPath: join(dir, 'report.json') }
}

const row = (component, result) => ({
  component,
  fixture: 'default',
  state: '-',
  condition: 'default',
  family: 'text-contrast',
  checker: 'axe',
  result,
})
const goodReport = () => ({
  declarationErrors: [],
  removed: [],
  results: [row('alpha', 'pass'), row('beta', 'not-enrolled')],
})

/** A runner that records commands; `onCheck` plays the claims check. */
const harness = ({ status = 0, report, onCheck } = {}) => {
  const paths = setup()
  const calls = []
  const run = (command, args, options) => {
    calls.push({ command, args, env: options?.env })
    if (args.includes('check:claims')) {
      onCheck?.(paths)
      if (report !== undefined) {
        writeFileSync(paths.reportPath, JSON.stringify(report))
      }
      return { status, stdout: '' }
    }
    return { status: 0, stdout: '' }
  }
  const errors = []
  const go = () =>
    publish({
      run,
      ...paths,
      env: {},
      stderr: (text) => errors.push(text),
    })
  return { calls, errors, go, paths }
}

const published = (calls) =>
  calls.filter((call) => call.args.includes('changeset'))

describe('release: publish gate', () => {
  it('publishes once, after the check, on a good report', () => {
    const { calls, go, paths } = harness({ report: goodReport() })
    assert.equal(go(), 0)
    assert.equal(calls.length, 2)
    assert.ok(calls[0].args.includes('check:claims'))
    assert.equal(calls[0].env.FIXTURES_CLAIMS_REPORT, paths.reportPath)
    assert.deepEqual(calls[1].args, ['exec', 'changeset', 'publish'])
  })

  it('refuses on a failing claim', () => {
    const report = goodReport()
    report.results.push(row('alpha', 'violation'))
    const { calls, errors, go } = harness({ status: 1, report })
    assert.equal(go(), 1)
    assert.equal(published(calls).length, 0)
    assert.match(errors.join(''), /exited with status 1/u)
    assert.match(errors.join(''), /violation/u)
  })

  it('refuses on a missing report', () => {
    const { calls, errors, go } = harness()
    assert.equal(go(), 1)
    assert.equal(published(calls).length, 0)
    assert.match(errors.join(''), /wrote no report/u)
  })

  it('deletes a stale report before the check, so it counts as missing', () => {
    const { calls, errors, go, paths } = harness({
      onCheck: ({ reportPath }) => {
        assert.throws(() => readFileSync(reportPath))
      },
    })
    writeFileSync(paths.reportPath, JSON.stringify(goodReport()))
    assert.equal(go(), 1)
    assert.equal(published(calls).length, 0)
    assert.match(errors.join(''), /wrote no report/u)
  })

  for (const result of ['indeterminate', 'violation']) {
    it(`refuses a ${result} row despite exit 0`, () => {
      const report = goodReport()
      report.results.push(row('alpha', result))
      const { calls, go } = harness({ report })
      assert.equal(go(), 1)
      assert.equal(published(calls).length, 0)
    })
  }

  it('refuses on declaration errors and removed declarations', () => {
    for (const key of ['declarationErrors', 'removed']) {
      const report = { ...goodReport(), [key]: ['broken'] }
      const { calls, go } = harness({ report })
      assert.equal(go(), 1, key)
      assert.equal(published(calls).length, 0)
    }
  })

  it('refuses when a static component is missing from the results', () => {
    const report = goodReport()
    report.results = report.results.filter((item) => item.component !== 'beta')
    const { calls, errors, go } = harness({ report })
    assert.equal(go(), 1)
    assert.equal(published(calls).length, 0)
    assert.match(errors.join(''), /"beta" is missing/u)
  })

  it('refuses a not-enrolled component that also has a pass row', () => {
    const report = goodReport()
    report.results.push(row('beta', 'pass'))
    const { calls, go } = harness({ report })
    assert.equal(go(), 1)
    assert.equal(published(calls).length, 0)
  })

  it('refuses an empty or invalid report', () => {
    for (const report of [{ ...goodReport(), results: [] }, 'not json']) {
      const { calls, go, paths } = harness({
        onCheck: ({ reportPath }) => {
          if (typeof report === 'string') writeFileSync(reportPath, report)
        },
        report: typeof report === 'string' ? undefined : report,
      })
      assert.equal(go(), 1, paths.reportPath)
      assert.equal(published(calls).length, 0)
    }
  })
})

describe('release: static pages', () => {
  it('counts a page with CRLF line endings or a quoted kind', () => {
    const { componentsDir } = setup()
    writeFileSync(
      join(componentsDir, 'crlf.md'),
      '---\r\nname: X\r\nkind: static\r\n---\r\n# X\r\n',
    )
    writeFileSync(
      join(componentsDir, 'quoted.md'),
      "---\nname: X\nkind: 'static'\n---\n# X\n",
    )
    assert.deepEqual(staticSlugs(componentsDir), [
      'alpha',
      'beta',
      'crlf',
      'quoted',
    ])
  })
})

describe('release: root script', () => {
  it('builds, then runs the gate, and never publishes directly', () => {
    const { scripts } = JSON.parse(
      readFileSync(join(root, 'package.json'), 'utf8'),
    )
    assert.equal(
      scripts.release,
      'pnpm build && node scripts/release.mjs publish',
    )
    assert.ok(!scripts.release.includes('changeset publish'))
  })
})

describe('release: attach', () => {
  const version = '1.2.3'
  const { tag, reportUrl } = releaseLinks(version)
  const published = JSON.stringify([
    { name: '@pathableai/react', version: '9.9.9' },
    { name: '@pathableai/styles', version },
  ])
  const attachWith = ({ packages = published, exists = true, url } = {}) => {
    const paths = setup()
    if (exists) writeFileSync(paths.reportPath, '{}')
    const calls = []
    const errors = []
    const run = (command, args) => {
      calls.push([command, ...args])
      return {
        status: 0,
        stdout: JSON.stringify({
          assets: [
            {
              name: 'accessibility-claims-report.json',
              browser_download_url: url ?? reportUrl,
            },
          ],
        }),
      }
    }
    const code = attach({
      run,
      reportPath: paths.reportPath,
      env: { PUBLISHED_PACKAGES: packages },
      stdout: () => {},
      stderr: (text) => errors.push(text),
    })
    return { code, calls, errors, paths }
  }

  it('skips when styles was not published', () => {
    const { code, calls } = attachWith({
      packages: JSON.stringify([
        { name: '@pathableai/react', version: '1.0.0' },
      ]),
    })
    assert.equal(code, 0)
    assert.equal(calls.length, 0)
  })

  it('uploads to the styles release tag and checks the asset URL', () => {
    const { code, calls, paths } = attachWith()
    assert.equal(code, 0)
    assert.equal(tag, '@pathableai/styles@1.2.3')
    assert.deepEqual(calls[0].slice(0, 4), ['gh', 'release', 'upload', tag])
    assert.equal(calls[0][4], paths.reportPath)
    assert.deepEqual(calls[1], [
      'gh',
      'api',
      `repos/PathableAI-org/styles/releases/tags/${encodeURIComponent(tag)}`,
    ])
  })

  it('errors on a missing report', () => {
    const { code, calls, errors } = attachWith({ exists: false })
    assert.equal(code, 1)
    assert.equal(calls.length, 0)
    assert.match(errors.join(''), /No report/u)
  })

  it('accepts the slash-unencoded form of the same URL', () => {
    const { code } = attachWith({ url: reportUrl.replace('%2F', '/') })
    assert.equal(code, 0)
  })

  it('errors on a different tag or asset name', () => {
    for (const url of [
      reportUrl.replace('1.2.3', '1.2.4'),
      reportUrl.replace('claims-report', 'other'),
    ]) {
      assert.equal(attachWith({ url }).code, 1, url)
    }
  })

  it('errors when the download URL differs from the entry point link', () => {
    const { code, errors } = attachWith({ url: 'https://example.com/x.json' })
    assert.equal(code, 1)
    assert.match(errors.join(''), /not https:\/\/github\.com/u)
  })
})
