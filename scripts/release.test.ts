/**
 * The release script: the commands it runs, its report file, messages and exit
 * codes. Every pnpm and gh call goes to a recording spawner.
 */
import { spawnSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { NodeServices } from '@effect/platform-node'
import { assert, describe, it } from '@effect/vitest'
import {
  ConfigProvider,
  Effect,
  Fiber,
  Layer,
  PlatformError,
  Predicate,
  Sink,
  Stdio,
  Stream,
} from 'effect'
import { ChildProcessSpawner } from 'effect/process'
import { TestClock, TestConsole } from 'effect/testing'

import { Checkout, program, releaseLayer, staticSlugs } from './release.ts'

const script = join(dirname(fileURLToPath(import.meta.url)), 'release.ts')
const root = join(dirname(script), '..')

const { releaseLinks } = createRequire(import.meta.url)(
  '@pathableai/component-pages',
) as {
  releaseLinks: (version: string) => { tag: string; reportUrl: string }
}

const version = '1.2.3'
const { tag, reportUrl } = releaseLinks(version)
const lookupPath = `repos/PathableAI-org/styles/releases/tags/${encodeURIComponent(tag)}`

const setup = Effect.acquireRelease(
  Effect.sync(() => {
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
    return {
      dir,
      componentsDir,
      reportPath: join(dir, 'report.json'),
      stylesPackagePath: join(dir, 'package.json'),
    }
  }),
  ({ dir }) => Effect.sync(() => rmSync(dir, { recursive: true, force: true })),
)

type Paths = Effect.Success<typeof setup>

const row = (component: string, result: string) => ({
  component,
  fixture: 'default',
  state: '-',
  condition: 'default',
  family: 'text-contrast',
  checker: 'axe',
  result,
})
const goodReport = () => ({
  declarationErrors: [] as Array<string>,
  removed: [] as Array<string>,
  results: [row('alpha', 'pass'), row('beta', 'pass')],
})

const assets = (url: string) =>
  JSON.stringify({
    assets: [
      {
        name: 'accessibility-claims-report.json',
        browser_download_url: url,
      },
    ],
  })

interface Answer {
  readonly exitCode?: number
  readonly stdout?: string
  readonly stderr?: string
  readonly signal?: 'SIGTERM'
  readonly missing?: boolean
}

interface Call {
  readonly argv: ReadonlyArray<string>
  readonly cwd: string | undefined
  readonly env: Readonly<Record<string, unknown>> | undefined
  readonly extendEnv: boolean | undefined
}

const isCheck = (argv: ReadonlyArray<string>) => argv.includes('check:claims')
const isUpload = (argv: ReadonlyArray<string>) => argv[2] === 'upload'
const isLookup = (argv: ReadonlyArray<string>) => argv[1] === 'api'

interface Options {
  readonly argv: ReadonlyArray<string>
  readonly env?: Record<string, string>
  /** Answers each command; a command it gives no answer for succeeds. */
  readonly answer?: (argv: ReadonlyArray<string>) => Answer | undefined
}

/** The program over a scratch checkout, with every command recorded. */
const harness = (paths: Paths, { argv, env = {}, answer }: Options) => {
  const calls: Array<Call> = []
  const stdout: Array<string> = []
  const spawner = ChildProcessSpawner.make((command) => {
    assert(command._tag === 'StandardCommand')
    const line = [command.command, ...command.args.filter(Predicate.isString)]
    calls.push({
      argv: line,
      cwd: command.options.cwd,
      env: command.options.env,
      extendEnv: command.options.extendEnv,
    })
    const given = answer?.(line) ?? {}
    if (given.missing) {
      return Effect.fail(
        PlatformError.systemError({
          _tag: 'NotFound',
          module: 'ChildProcess',
          method: 'spawn',
        }),
      )
    }
    const code = ChildProcessSpawner.ExitCode(given.exitCode ?? 0)
    const encode = (value: string) =>
      Stream.succeed(new TextEncoder().encode(value))
    return Effect.succeed(
      ChildProcessSpawner.makeHandle({
        pid: ChildProcessSpawner.ProcessId(1),
        exitCode: Effect.succeed(code),
        exitStatus: Effect.succeed(
          given.signal
            ? { _tag: 'Signaled', signal: given.signal }
            : { _tag: 'Exited', code },
        ),
        isRunning: Effect.succeed(false),
        kill: () => Effect.void,
        stdin: Sink.drain,
        stdout: encode(given.stdout ?? ''),
        stderr: encode(given.stderr ?? ''),
        all: Stream.empty,
        getInputFd: () => Sink.drain,
        getOutputFd: () => Stream.empty,
        unref: Effect.succeed(Effect.void),
      }),
    )
  })
  const layer = releaseLayer(Checkout.layerTest(paths)).pipe(
    Layer.provideMerge(
      Layer.mergeAll(
        Layer.succeed(ChildProcessSpawner.ChildProcessSpawner, spawner),
        Stdio.layerTest({
          args: Effect.succeed(argv),
          stdout: () =>
            Sink.forEach((chunk: string | Uint8Array) =>
              Effect.sync(() => {
                stdout.push(Buffer.from(chunk).toString('utf8'))
              }),
            ),
        }),
        ConfigProvider.layer(
          ConfigProvider.fromEnv({
            env: { RELEASE_REPORT_PATH: paths.reportPath, ...env },
          }),
        ),
      ),
    ),
    Layer.provideMerge(NodeServices.layer),
  )
  const run = program.pipe(
    Effect.match({
      onFailure: (error) => (error._tag === 'ExitStatus' ? error.code : -1),
      onSuccess: () => 0,
    }),
    Effect.provide(layer),
  )
  return { calls, run, stdout: () => stdout.join('') }
}

const errorText = Effect.map(TestConsole.errorLines, (lines) =>
  lines.map((line) => `${String(line)}\n`).join(''),
)

const logText = Effect.map(TestConsole.logLines, (lines) =>
  lines.map((line) => `${String(line)}\n`).join(''),
)

/** Waits in real time until `count` lines have gone to standard error. */
const errorsReach = (count: number) =>
  Effect.gen(function* () {
    while ((yield* TestConsole.errorLines).length < count) {
      yield* TestClock.withLive(Effect.sleep('1 millis'))
    }
  })

interface Gate {
  readonly status?: number
  readonly report?: unknown
  readonly reportText?: string
  readonly onCheck?: (paths: Paths) => void
}

/** An answer in which the claims check writes `report`. */
const claimsCheck =
  (paths: Paths, { status = 0, report, reportText, onCheck }: Gate) =>
  (argv: ReadonlyArray<string>): Answer | undefined => {
    if (!isCheck(argv)) return undefined
    onCheck?.(paths)
    if (report !== undefined) {
      writeFileSync(paths.reportPath, JSON.stringify(report))
    }
    if (reportText !== undefined) {
      writeFileSync(paths.reportPath, reportText)
    }
    return { exitCode: status }
  }

const publishWith = (gate: Gate = {}, before?: (paths: Paths) => void) =>
  Effect.gen(function* () {
    const paths = yield* setup
    before?.(paths)
    const { calls, run } = harness(paths, {
      argv: ['publish'],
      answer: claimsCheck(paths, gate),
    })
    const code = yield* run
    return { code, calls, paths, errors: yield* errorText }
  })

const published = (calls: ReadonlyArray<Call>) =>
  calls.filter((call) => call.argv.includes('changeset'))

const checkCommand = ['pnpm', '--filter', '@pathableai/harness', 'check:claims']
const publishCommand = ['pnpm', 'exec', 'changeset', 'publish']

describe('release: publish gate', () => {
  it.effect('publishes once, after the check, on a good report', () =>
    Effect.gen(function* () {
      const { code, calls, paths } = yield* publishWith({
        report: goodReport(),
      })
      assert.strictEqual(code, 0)
      assert.deepStrictEqual(calls, [
        {
          argv: checkCommand,
          cwd: root,
          env: { FIXTURES_CLAIMS_REPORT: paths.reportPath },
          extendEnv: true,
        },
        {
          argv: publishCommand,
          cwd: root,
          env: undefined,
          extendEnv: undefined,
        },
      ])
    }),
  )

  it.effect(
    "passes the publish's output through and exits with its status",
    () =>
      Effect.gen(function* () {
        const paths = yield* setup
        const check = claimsCheck(paths, { report: goodReport() })
        const { run, stdout } = harness(paths, {
          argv: ['publish'],
          answer: (argv) =>
            check(argv) ?? { exitCode: 7, stdout: 'New tag: a@1.0.0\n' },
        })
        assert.strictEqual(yield* run, 7)
        assert.strictEqual(stdout(), 'New tag: a@1.0.0\n')
      }),
  )

  it.effect('counts a publish killed by a signal, or not started, as 1', () =>
    Effect.gen(function* () {
      for (const ending of [
        { signal: 'SIGTERM' },
        { missing: true },
      ] as const) {
        const paths = yield* setup
        const check = claimsCheck(paths, { report: goodReport() })
        const { run } = harness(paths, {
          argv: ['publish'],
          answer: (argv) => check(argv) ?? ending,
        })
        assert.strictEqual(yield* run, 1)
      }
      assert.match(yield* errorText, /^pnpm could not run: /mu)
    }),
  )

  it.effect('refuses on a failing claim', () =>
    Effect.gen(function* () {
      const report = goodReport()
      report.results.push(row('alpha', 'violation'))
      const { code, calls, errors } = yield* publishWith({ status: 1, report })
      assert.strictEqual(code, 1)
      assert.strictEqual(published(calls).length, 0)
      assert.strictEqual(
        errors,
        'Release refused: no package was published.\n- the claims check exited with status 1\n- result "violation" for alpha/default (text-contrast, default)\n',
      )
    }),
  )

  it.effect('refuses on a missing report', () =>
    Effect.gen(function* () {
      const { code, calls, errors } = yield* publishWith()
      assert.strictEqual(code, 1)
      assert.strictEqual(published(calls).length, 0)
      assert.match(errors, /wrote no report/u)
    }),
  )

  it.effect(
    'deletes a stale report before the check, so it counts as missing',
    () =>
      Effect.gen(function* () {
        const present: Array<boolean> = []
        const { code, calls, errors } = yield* publishWith(
          {
            onCheck: ({ reportPath }) => present.push(existsSync(reportPath)),
          },
          ({ reportPath }) =>
            writeFileSync(reportPath, JSON.stringify(goodReport())),
        )
        assert.deepStrictEqual(present, [false])
        assert.strictEqual(code, 1)
        assert.strictEqual(published(calls).length, 0)
        assert.match(errors, /wrote no report/u)
      }),
  )

  for (const result of ['indeterminate', 'violation']) {
    it.effect(`refuses a ${result} row despite exit 0`, () =>
      Effect.gen(function* () {
        const report = goodReport()
        report.results.push(row('alpha', result))
        const { code, calls } = yield* publishWith({ report })
        assert.strictEqual(code, 1)
        assert.strictEqual(published(calls).length, 0)
      }),
    )
  }

  it.effect('refuses on declaration errors and removed declarations', () =>
    Effect.gen(function* () {
      for (const key of ['declarationErrors', 'removed']) {
        const report = { ...goodReport(), [key]: ['broken'] }
        const { code, calls } = yield* publishWith({ report })
        assert.strictEqual(code, 1, key)
        assert.strictEqual(published(calls).length, 0)
      }
    }),
  )

  it.effect('refuses when a static component is missing from the results', () =>
    Effect.gen(function* () {
      const report = goodReport()
      report.results = report.results.filter(
        (item) => item.component !== 'beta',
      )
      const { code, calls, errors } = yield* publishWith({ report })
      assert.strictEqual(code, 1)
      assert.strictEqual(published(calls).length, 0)
      assert.match(errors, /"beta" is missing/u)
    }),
  )

  it.effect('refuses a report with a not-enrolled row', () =>
    Effect.gen(function* () {
      const report = goodReport()
      report.results = [row('alpha', 'pass'), row('beta', 'not-enrolled')]
      const { code, calls, errors } = yield* publishWith({ report })
      assert.strictEqual(code, 1)
      assert.strictEqual(published(calls).length, 0)
      assert.match(errors, /result "not-enrolled" for beta/u)
    }),
  )

  it.effect('refuses a not-enrolled component that also has a pass row', () =>
    Effect.gen(function* () {
      const report = goodReport()
      report.results.push(row('beta', 'not-enrolled'))
      const { code, calls, errors } = yield* publishWith({ report })
      assert.strictEqual(code, 1)
      assert.strictEqual(published(calls).length, 0)
      assert.match(errors, /"beta" is both not enrolled and checked/u)
    }),
  )

  it.effect('refuses an empty or invalid report', () =>
    Effect.gen(function* () {
      for (const gate of [
        { report: { ...goodReport(), results: [] } },
        { reportText: 'not json' },
      ]) {
        const { code, calls, paths } = yield* publishWith(gate)
        assert.strictEqual(code, 1, paths.reportPath)
        assert.strictEqual(published(calls).length, 0)
      }
    }),
  )
})

describe('release: static pages', () => {
  it.effect('counts a page with CRLF line endings or a quoted kind', () =>
    Effect.gen(function* () {
      const { componentsDir } = yield* setup
      writeFileSync(
        join(componentsDir, 'crlf.md'),
        '---\r\nname: X\r\nkind: component\r\nimplementations:\r\n  styles:\r\n    behaviour: static\r\n    visibility: public\r\n---\r\n# X\r\n',
      )
      writeFileSync(
        join(componentsDir, 'quoted.md'),
        "---\nname: X\nkind: 'component'\nimplementations:\n  styles:\n    behaviour: 'static'\n    visibility: 'public'\n---\n# X\n",
      )
      assert.deepStrictEqual(staticSlugs(componentsDir), [
        'alpha',
        'beta',
        'crlf',
        'quoted',
      ])
    }),
  )

  it.effect('is the pages that are static and public in styles (V-006)', () =>
    Effect.gen(function* () {
      const { componentsDir } = yield* setup
      const page = (name: string, implementations: string) =>
        writeFileSync(
          join(componentsDir, `${name}.md`),
          `---\nname: X\nkind: component\nimplementations:\n${implementations}---\n# X\n`,
        )
      const entry = (pkg: string, behaviour: string, visibility: string) =>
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
      assert.deepStrictEqual(staticSlugs(componentsDir), [
        'alpha',
        'beta',
        'mixed',
      ])
    }),
  )
})

describe('release: root script', () => {
  it('builds, then runs the gate, and never publishes directly', () => {
    const { scripts } = JSON.parse(
      readFileSync(join(root, 'package.json'), 'utf8'),
    ) as { scripts: Record<string, string> }
    assert.strictEqual(
      scripts.release,
      'pnpm build && node scripts/release.ts publish',
    )
    assert.notInclude(scripts.release, 'changeset publish')
  })
})

describe('release: command line', () => {
  it.effect('exits 2 with the usage for any other command', () =>
    Effect.gen(function* () {
      for (const argv of [[], ['ship'], ['--help']]) {
        const paths = yield* setup
        const { calls, run } = harness(paths, { argv })
        assert.strictEqual(yield* run, 2)
        assert.strictEqual(calls.length, 0)
      }
      assert.strictEqual(
        yield* errorText,
        'usage: node scripts/release.ts publish|attach|reattach\n'.repeat(3),
      )
    }),
  )

  it.effect('ignores arguments after the command', () =>
    Effect.gen(function* () {
      const paths = yield* setup
      const { run } = harness(paths, { argv: ['attach', '--force', 'x'] })
      assert.strictEqual(yield* run, 0)
    }),
  )

  it('runs under Node directly', () => {
    const result = spawnSync(process.execPath, [script], { encoding: 'utf8' })
    assert.strictEqual(result.status, 2)
    assert.strictEqual(
      result.stderr,
      'usage: node scripts/release.ts publish|attach|reattach\n',
    )
  })
})

const publishedPackages = JSON.stringify([
  { name: '@pathableai/react', version: '9.9.9' },
  { name: '@pathableai/styles', version },
])

interface Attach {
  readonly packages?: string
  readonly exists?: boolean
  readonly answer?: (argv: ReadonlyArray<string>) => Answer | undefined
  readonly url?: string
}

const attachHarness = ({
  packages = publishedPackages,
  exists = true,
  url = reportUrl,
  answer,
}: Attach = {}) =>
  Effect.gen(function* () {
    const paths = yield* setup
    if (exists) writeFileSync(paths.reportPath, '{}')
    const built = harness(paths, {
      argv: ['attach'],
      env: { PUBLISHED_PACKAGES: packages },
      answer: (argv) =>
        answer?.(argv) ??
        (isLookup(argv) ? { stdout: assets(url) } : undefined),
    })
    return { ...built, paths }
  })

/** Runs `attach` to its end, passing the retry waits on the test clock. */
const attachWith = (options: Attach = {}) =>
  Effect.gen(function* () {
    const built = yield* attachHarness(options)
    const fiber = yield* Effect.forkChild(built.run)
    let finished = false
    fiber.addObserver(() => {
      finished = true
    })
    while (!finished) {
      yield* TestClock.withLive(Effect.sleep('1 millis'))
      yield* TestClock.adjust('1 second')
    }
    const code = yield* Fiber.join(fiber)
    return { ...built, code, errors: yield* errorText }
  })

const uploadCommand = (paths: Paths) => [
  'gh',
  'release',
  'upload',
  tag,
  paths.reportPath,
  '--clobber',
]
const lookupCommand = ['gh', 'api', lookupPath]

describe('release: attach', () => {
  it.effect('skips when styles was not published', () =>
    Effect.gen(function* () {
      for (const packages of [
        JSON.stringify([{ name: '@pathableai/react', version: '1.0.0' }]),
        '',
      ]) {
        const { code, calls } = yield* attachWith({ packages })
        assert.strictEqual(code, 0)
        assert.strictEqual(calls.length, 0)
      }
      assert.strictEqual(
        yield* logText,
        '@pathableai/styles was not published; nothing to attach.\n'.repeat(2),
      )
    }),
  )

  it.effect('refuses published packages it cannot read', () =>
    Effect.gen(function* () {
      for (const packages of ['[', '{}']) {
        const { code, calls } = yield* attachWith({ packages })
        assert.strictEqual(code, 1)
        assert.strictEqual(calls.length, 0)
      }
      assert.strictEqual(
        yield* errorText,
        'PUBLISHED_PACKAGES is not valid JSON\nPUBLISHED_PACKAGES is not a list of packages, each with a name and a version\n',
      )
    }),
  )

  it.effect('uploads to the styles release tag and checks the asset URL', () =>
    Effect.gen(function* () {
      const { code, calls, paths } = yield* attachWith()
      assert.strictEqual(code, 0)
      assert.strictEqual(tag, '@pathableai/styles@1.2.3')
      assert.deepStrictEqual(
        calls.map((call) => [call.argv, call.cwd, call.env]),
        [
          [uploadCommand(paths), root, undefined],
          [lookupCommand, root, undefined],
        ],
      )
      assert.strictEqual(
        yield* logText,
        `Attached the accessibility report to ${tag}.\n`,
      )
    }),
  )

  it.effect('errors on a missing report', () =>
    Effect.gen(function* () {
      const { code, calls, errors, paths } = yield* attachWith({
        exists: false,
      })
      assert.strictEqual(code, 1)
      assert.strictEqual(calls.length, 0)
      assert.strictEqual(
        errors,
        `No report at ${paths.reportPath} to attach to ${tag}\n`,
      )
    }),
  )

  it.effect('accepts the slash-unencoded form of the same URL', () =>
    Effect.gen(function* () {
      const { code } = yield* attachWith({
        url: reportUrl.replace('%2F', '/'),
      })
      assert.strictEqual(code, 0)
    }),
  )

  it.effect('errors on a different tag or asset name', () =>
    Effect.gen(function* () {
      for (const url of [
        reportUrl.replace('1.2.3', '1.2.4'),
        reportUrl.replace('claims-report', 'other'),
      ]) {
        assert.strictEqual((yield* attachWith({ url })).code, 1, url)
      }
    }),
  )

  it.effect(
    'errors when the download URL differs from the entry point link',
    () =>
      Effect.gen(function* () {
        const { code, errors } = yield* attachWith({
          url: 'https://example.com/x.json',
        })
        assert.strictEqual(code, 1)
        assert.match(errors, /not https:\/\/github\.com/u)
      }),
  )

  it.effect('reports a missing release tag when the lookup fails', () =>
    Effect.gen(function* () {
      const { code, calls, errors } = yield* attachWith({
        answer: (argv) =>
          isLookup(argv)
            ? { exitCode: 1, stderr: 'gh: Not Found (HTTP 404)\n' }
            : undefined,
      })
      assert.strictEqual(code, 1)
      assert.strictEqual(calls.length, 6)
      assert.include(
        errors,
        `gh: Not Found (HTTP 404)\nThe report's download URL is missing, not ${reportUrl}, the URL the entry point links to (attempt 1 of 3)\n`,
      )
    }),
  )

  it.effect('counts a lookup that prints no JSON as a missing URL', () =>
    Effect.gen(function* () {
      const { code, errors } = yield* attachWith({
        answer: (argv) => (isLookup(argv) ? { stdout: 'oops' } : undefined),
      })
      assert.strictEqual(code, 1)
      assert.match(errors, /download URL is missing/u)
    }),
  )

  it.effect('retries a failed upload and then succeeds', () =>
    Effect.gen(function* () {
      let uploads = 0
      const { calls, run } = yield* attachHarness({
        answer: (argv) => {
          if (!isUpload(argv)) return undefined
          uploads += 1
          return { exitCode: uploads < 3 ? 1 : 0 }
        },
      })
      const fiber = yield* Effect.forkChild(run)
      // The waits are 10 and then 20 seconds.
      yield* errorsReach(1)
      yield* TestClock.adjust('9 seconds')
      assert.strictEqual(uploads, 1)
      yield* TestClock.adjust('1 second')
      yield* errorsReach(2)
      yield* TestClock.adjust('19 seconds')
      assert.strictEqual(uploads, 2)
      yield* TestClock.adjust('1 second')
      assert.strictEqual(yield* Fiber.join(fiber), 0)
      assert.strictEqual(uploads, 3)
      // A failed upload is not looked up.
      assert.strictEqual(calls.filter((call) => isLookup(call.argv)).length, 1)
      assert.strictEqual(
        yield* errorText,
        `Uploading the report to ${tag} failed (attempt 1 of 3)\nUploading the report to ${tag} failed (attempt 2 of 3)\n`,
      )
    }),
  )

  it.effect('gives up after three attempts and says how to repair', () =>
    Effect.gen(function* () {
      const url = 'https://example.com/x.json'
      const { calls, run } = yield* attachHarness({ url })
      const uploads = () => calls.filter((call) => isUpload(call.argv)).length
      const fiber = yield* Effect.forkChild(run)
      // Two waits, of 10 and then 20 seconds, and none after the last attempt.
      yield* errorsReach(1)
      yield* TestClock.adjust('9 seconds')
      assert.strictEqual(uploads(), 1)
      yield* TestClock.adjust('1 second')
      yield* errorsReach(2)
      yield* TestClock.adjust('19 seconds')
      assert.strictEqual(uploads(), 2)
      yield* TestClock.adjust('1 second')
      assert.strictEqual(yield* Fiber.join(fiber), 1)
      assert.strictEqual(uploads(), 3)
      const errors = yield* errorText
      const failure = `The report's download URL is ${url}, not ${reportUrl}, the URL the entry point links to`
      assert.strictEqual(
        errors,
        `${failure} (attempt 1 of 3)\n${failure} (attempt 2 of 3)\n${failure} (attempt 3 of 3)\nThe report was not attached to ${tag}. Repair it by running the Release workflow by hand (workflow_dispatch) with version ${version}.\n`,
      )
    }),
  )
})

interface Reattach {
  readonly env?: Record<string, string>
  readonly pkgVersion?: string
  readonly report?: unknown
}

const reattachWith = ({
  env = { STYLES_VERSION: version },
  pkgVersion = version,
  report = goodReport(),
}: Reattach = {}) =>
  Effect.gen(function* () {
    const paths = yield* setup
    writeFileSync(
      paths.stylesPackagePath,
      JSON.stringify({ version: pkgVersion }),
    )
    const check = claimsCheck(paths, { report })
    const { calls, run } = harness(paths, {
      argv: ['reattach'],
      env,
      answer: (argv) =>
        check(argv) ??
        (isLookup(argv) ? { stdout: assets(reportUrl) } : undefined),
    })
    const code = yield* run
    return { code, calls, paths, errors: yield* errorText }
  })

describe('release: reattach', () => {
  it.effect('gates, then attaches, and never publishes', () =>
    Effect.gen(function* () {
      const { code, calls, paths } = yield* reattachWith()
      assert.strictEqual(code, 0)
      assert.deepStrictEqual(
        calls.map((call) => call.argv),
        [checkCommand, uploadCommand(paths), lookupCommand],
      )
      assert.deepStrictEqual(calls[0]?.env, {
        FIXTURES_CLAIMS_REPORT: paths.reportPath,
      })
    }),
  )

  it.effect('refuses a version that is not plain semver', () =>
    Effect.gen(function* () {
      for (const value of [undefined, '', '1.2', '1.2.3-beta.1', '1.2.3; rm']) {
        const { code, calls, errors } = yield* reattachWith({
          env: value === undefined ? {} : { STYLES_VERSION: value },
        })
        assert.strictEqual(code, 1, String(value))
        assert.strictEqual(calls.length, 0)
        assert.include(
          errors,
          `STYLES_VERSION "${value ?? ''}" is not a plain semver version\n`,
        )
      }
    }),
  )

  it.effect('refuses a version that differs from the checked-out package', () =>
    Effect.gen(function* () {
      const { code, calls, errors } = yield* reattachWith({
        pkgVersion: '1.2.4',
      })
      assert.strictEqual(code, 1)
      assert.strictEqual(calls.length, 0)
      assert.strictEqual(
        errors,
        'STYLES_VERSION 1.2.3 differs from the checked-out @pathableai/styles 1.2.4\n',
      )
    }),
  )

  it.effect('refuses when the gate finds a problem and attaches nothing', () =>
    Effect.gen(function* () {
      const { code, calls, errors } = yield* reattachWith({
        report: { ...goodReport(), results: [row('alpha', 'violation')] },
      })
      assert.strictEqual(code, 1)
      assert.strictEqual(
        calls.filter((call) => call.argv[0] === 'gh').length,
        0,
      )
      assert.match(errors, /^Reattach refused: nothing was attached\.\n- /u)
    }),
  )
})
