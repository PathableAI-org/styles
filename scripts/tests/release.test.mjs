import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, it } from 'node:test'

import { releaseLinks } from '@pathableai/component-pages'
import { attach, publish, reattach, staticSlugs } from '../release.mjs'

const root = join(import.meta.dirname, '../..')

const setup = () => {
  const dir = mkdtempSync(join(tmpdir(), 'release-'))
  const componentsDir = join(dir, 'components')
  mkdirSync(componentsDir)
  for (const slug of ['alpha', 'beta']) {
    writeFileSync(
      join(componentsDir, `${slug}.md`),
      `---\nname: X\nkind: component\nimplementations:\n  styles:\n    behaviour: static\n    visibility: public\n---\n# X\n`,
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
  results: [row('alpha', 'pass'), row('beta', 'pass')],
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

  it('refuses a report with a not-enrolled row', () => {
    const report = goodReport()
    report.results = [row('alpha', 'pass'), row('beta', 'not-enrolled')]
    const { calls, errors, go } = harness({ report })
    assert.equal(go(), 1)
    assert.equal(published(calls).length, 0)
    assert.match(errors.join(''), /result "not-enrolled" for beta/u)
  })

  it('refuses a not-enrolled component that also has a pass row', () => {
    const report = goodReport()
    report.results.push(row('beta', 'not-enrolled'))
    const { calls, errors, go } = harness({ report })
    assert.equal(go(), 1)
    assert.equal(published(calls).length, 0)
    assert.match(errors.join(''), /"beta" is both not enrolled and checked/u)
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
      '---\r\nname: X\r\nkind: component\r\nimplementations:\r\n  styles:\r\n    behaviour: static\r\n    visibility: public\r\n---\r\n# X\r\n',
    )
    writeFileSync(
      join(componentsDir, 'quoted.md'),
      "---\nname: X\nkind: 'component'\nimplementations:\n  styles:\n    behaviour: 'static'\n    visibility: 'public'\n---\n# X\n",
    )
    assert.deepEqual(staticSlugs(componentsDir), [
      'alpha',
      'beta',
      'crlf',
      'quoted',
    ])
  })

  it('is the pages that are static and public in styles (V-006)', () => {
    const { componentsDir } = setup()
    const page = (name, implementations) =>
      writeFileSync(
        join(componentsDir, `${name}.md`),
        `---\nname: X\nkind: component\nimplementations:\n${implementations}---\n# X\n`,
      )
    const entry = (pkg, behaviour, visibility) =>
      `  ${pkg}:\n    behaviour: ${behaviour}\n    visibility: ${visibility}\n`
    // Static and public in styles, interactive in React: in the gate.
    page(
      'mixed',
      entry('styles', 'static', 'public') +
        entry('react', 'interactive', 'public'),
    )
    // Interactive in styles, and internal in styles: not in the gate.
    page('dynamic', entry('styles', 'interactive', 'public'))
    page('hidden', entry('styles', 'static', 'internal'))
    // Static in React only: not in the gate.
    page('reactonly', entry('react', 'static', 'public'))
    assert.deepEqual(staticSlugs(componentsDir), ['alpha', 'beta', 'mixed'])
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
    const sleeps = []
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
      sleep: (seconds) => sleeps.push(seconds),
    })
    return { code, calls, errors, paths, sleeps }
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

  it('retries a failed upload and then succeeds', () => {
    const paths = setup()
    writeFileSync(paths.reportPath, '{}')
    let uploads = 0
    const sleeps = []
    const code = attach({
      run: (command, args) => {
        if (args[0] === 'release') {
          uploads += 1
          return { status: uploads < 3 ? 1 : 0, stdout: '' }
        }
        return {
          status: 0,
          stdout: JSON.stringify({
            assets: [
              {
                name: 'accessibility-claims-report.json',
                browser_download_url: reportUrl,
              },
            ],
          }),
        }
      },
      reportPath: paths.reportPath,
      env: { PUBLISHED_PACKAGES: published },
      stdout: () => {},
      stderr: () => {},
      sleep: (seconds) => sleeps.push(seconds),
    })
    assert.equal(code, 0)
    assert.equal(uploads, 3)
    assert.equal(sleeps.length, 2)
  })

  it('gives up after three attempts and says how to repair', () => {
    const { code, calls, errors, sleeps } = attachWith({
      url: 'https://example.com/x.json',
    })
    assert.equal(code, 1)
    assert.equal(calls.filter((call) => call[1] === 'release').length, 3)
    assert.equal(sleeps.length, 2)
    assert.match(errors.join(''), /workflow_dispatch/u)
  })
})

describe('release: reattach', () => {
  const version = '1.2.3'
  const { reportUrl } = releaseLinks(version)
  const reattachWith = ({
    env = { STYLES_VERSION: version },
    pkgVersion = version,
    report = goodReport(),
  } = {}) => {
    const paths = setup()
    const stylesPackagePath = join(paths.dir, 'package.json')
    writeFileSync(stylesPackagePath, JSON.stringify({ version: pkgVersion }))
    const calls = []
    const errors = []
    const run = (command, args) => {
      calls.push([command, ...args])
      if (args.includes('check:claims')) {
        writeFileSync(paths.reportPath, JSON.stringify(report))
        return { status: 0, stdout: '' }
      }
      return {
        status: 0,
        stdout: JSON.stringify({
          assets: [
            {
              name: 'accessibility-claims-report.json',
              browser_download_url: reportUrl,
            },
          ],
        }),
      }
    }
    const code = reattach({
      run,
      ...paths,
      stylesPackagePath,
      env,
      stdout: () => {},
      stderr: (text) => errors.push(text),
      sleep: () => {},
    })
    return { code, calls, errors }
  }

  it('gates, then attaches, and never publishes', () => {
    const { code, calls } = reattachWith()
    assert.equal(code, 0)
    assert.ok(calls[0].includes('check:claims'))
    assert.deepEqual(calls[1].slice(0, 3), ['gh', 'release', 'upload'])
    assert.equal(calls.filter((call) => call.includes('changeset')).length, 0)
  })

  it('refuses a version that is not plain semver', () => {
    for (const value of [undefined, '', '1.2', '1.2.3-beta.1', '1.2.3; rm']) {
      const { code, calls } = reattachWith({
        env: { STYLES_VERSION: value },
      })
      assert.equal(code, 1, String(value))
      assert.equal(calls.length, 0)
    }
  })

  it('refuses a version that differs from the checked-out package', () => {
    const { code, calls, errors } = reattachWith({ pkgVersion: '1.2.4' })
    assert.equal(code, 1)
    assert.equal(calls.length, 0)
    assert.match(errors.join(''), /differs/u)
  })

  it('refuses when the gate finds a problem and attaches nothing', () => {
    const { code, calls } = reattachWith({
      report: { ...goodReport(), results: [row('alpha', 'violation')] },
    })
    assert.equal(code, 1)
    assert.equal(calls.filter((call) => call[0] === 'gh').length, 0)
  })
})
