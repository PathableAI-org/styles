/**
 * The Storybook test launcher: its targets, arguments, child processes,
 * server lifecycle, messages and exit codes.
 */
import { spawn, spawnSync } from 'node:child_process'
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { delimiter, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { NodeServices } from '@effect/platform-node'
import { assert, describe, it } from '@effect/vitest'
import {
  Effect,
  Fiber,
  FileSystem,
  Layer,
  PlatformError,
  Predicate,
  Sink,
  Stdio,
  Stream,
} from 'effect'
import { ChildProcessSpawner } from 'effect/process'
import { TestClock, TestConsole } from 'effect/testing'

import {
  program,
  ServerError,
  StaticServer,
  type Target,
  targets,
  Targets,
  validateTarget,
} from './test-storybook.ts'

const script = join(
  dirname(fileURLToPath(import.meta.url)),
  'test-storybook.ts',
)
const root = join(dirname(script), '..')
const url = 'http://127.0.0.1:6006'
const staticDirectory = join(root, 'apps/storybook/storybook-static')

const styles = targets['styles'] as Target

const builds = [
  'pnpm --filter @pathable/storybook-contracts build',
  'pnpm --filter @pathableai/styles build',
  'pnpm --filter @pathable/storybook build-storybook',
]
const testCommand = `pnpm --filter @pathable/storybook exec test-storybook --url ${url} --index-json`
const filterMessage = 'Error: --filter requires a registered story-id prefix.'

/** The message `JSON.parse` rejects `text` with. */
const parserMessage = (text: string) => {
  try {
    JSON.parse(text)
  } catch (error) {
    return (error as Error).message
  }
  return assert.fail(`${text} is valid JSON`)
}

const filtered: Target = {
  ...styles,
  fixtures: { open: 'accordion--open', closed: 'accordion--closed' },
  filters: { accordion: 'contract-accordion', tabs: 'contract-tabs' },
}
const taggedIndex = JSON.stringify({
  entries: {
    'accordion--open': { tags: ['contract-accordion'] },
    'accordion--closed': { tags: ['contract-accordion'] },
  },
})

interface Ending {
  readonly exitCode?: number
  readonly signal?: 'SIGKILL'
  readonly missing?: boolean
}

interface Options {
  readonly argv?: ReadonlyArray<string>
  readonly registered?: Readonly<Record<string, Target>>
  /** Ends each command; a command it gives no ending for succeeds. */
  readonly answer?: (line: string) => Ending | undefined
  /** The text of `index.json`, or null when there is none. */
  readonly index?: string | null
  readonly hasDirectory?: boolean
  readonly portInUse?: boolean
  readonly ready?: boolean
}

const notFound = (method: string) =>
  PlatformError.systemError({
    _tag: 'NotFound',
    module: 'FileSystem',
    method,
    cause: new Error(`ENOENT: ${method}`),
  })

/** The program over test services, with every command and server event. */
const harness = ({
  argv = [],
  registered = targets,
  answer,
  index = '{"entries":{}}',
  hasDirectory = true,
  portInUse = false,
  ready = true,
}: Options) => {
  const events: Array<string> = []
  const environments: Array<unknown> = []
  const spawner = ChildProcessSpawner.make((command) => {
    assert(command._tag === 'StandardCommand')
    const line = [
      command.command,
      ...command.args.filter(Predicate.isString),
    ].join(' ')
    events.push(line)
    environments.push(command.options.env)
    assert.strictEqual(command.options.cwd, root)
    assert.strictEqual(command.options.extendEnv, true)
    assert.strictEqual(command.options.stdout, 'inherit')
    const given = answer?.(line) ?? {}
    if (given.missing) {
      return Effect.fail(
        PlatformError.systemError({
          _tag: 'NotFound',
          module: 'ChildProcess',
          method: 'spawn',
          cause: new Error('spawn pnpm ENOENT'),
        }),
      )
    }
    const code = ChildProcessSpawner.ExitCode(given.exitCode ?? 0)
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
        stdout: Stream.empty,
        stderr: Stream.empty,
        all: Stream.empty,
        getInputFd: () => Sink.drain,
        getOutputFd: () => Stream.empty,
        unref: Effect.succeed(Effect.void),
      }),
    )
  })
  const server = Layer.succeed(
    StaticServer,
    StaticServer.of({
      serve: ({ name, port, directory }) =>
        portInUse
          ? Effect.fail(new ServerError({ message: `port ${port} taken` }))
          : Effect.acquireRelease(
              Effect.sync(() => {
                events.push(`serve ${name} ${port} ${directory}`)
              }),
              () =>
                Effect.sync(() => {
                  events.push('stop')
                }),
            ),
      probe: () => Effect.succeed(ready),
    }),
  )
  const layer = Layer.mergeAll(
    server,
    Layer.succeed(ChildProcessSpawner.ChildProcessSpawner, spawner),
    Stdio.layerTest({ args: Effect.succeed(argv) }),
    FileSystem.layerNoop({
      access: () =>
        hasDirectory ? Effect.void : Effect.fail(notFound('access')),
      readFileString: () =>
        index === null
          ? Effect.fail(notFound('readFileString'))
          : Effect.succeed(index),
    }),
  ).pipe(Layer.provideMerge(NodeServices.layer))
  const run = program.pipe(
    Effect.match({
      onFailure: (error) => (error._tag === 'ExitStatus' ? 1 : -1),
      onSuccess: () => 0,
    }),
    Effect.provideService(Targets, registered),
    Effect.provide(layer),
  )
  return { run, events, environments }
}

/** Runs the program and returns what it did and wrote. */
const launch = (options: Options) =>
  Effect.gen(function* () {
    const { run, events, environments } = harness(options)
    const code = yield* run
    return {
      code,
      events,
      environments,
      stdout: yield* TestConsole.logLines,
      stderr: yield* TestConsole.errorLines,
    }
  })

const serveEvent = `serve styles 6006 ${staticDirectory}`

describe('validateTarget', () => {
  it.effect('accepts the registered styles target', () =>
    validateTarget(styles),
  )

  it.effect('names every missing piece of metadata', () =>
    Effect.gen(function* () {
      const error = yield* Effect.flip(
        validateTarget({ ...styles, staticDirectory: '', port: 0 }),
      )
      assert.strictEqual(
        error.message,
        'Target "styles" is missing required metadata: staticDirectory, port',
      )
    }),
  )

  it.effect('rejects shared contracts without capabilities', () =>
    Effect.gen(function* () {
      const error = yield* Effect.flip(
        validateTarget({ ...styles, sharedContracts: true }),
      )
      assert.strictEqual(
        error.message,
        'Target "styles" declares no shared capabilities.',
      )
    }),
  )
})

describe('a passing run', () => {
  for (const argv of [[], ['styles']]) {
    it.effect(`builds, serves, tests and stops for [${argv.join()}]`, () =>
      Effect.gen(function* () {
        const result = yield* launch({ argv })

        assert.strictEqual(result.code, 0)
        assert.deepStrictEqual(result.events, [
          ...builds,
          serveEvent,
          testCommand,
          'stop',
        ])
        assert.deepStrictEqual(result.environments, [
          {},
          {},
          {},
          { STORYBOOK_TARGET: 'styles', STORYBOOK_URL: url },
        ])
        assert.deepStrictEqual(result.stdout, [
          '\n=== Storybook target: styles ===',
          '✓ Target "styles" passed.',
        ])
        assert.deepStrictEqual(result.stderr, [])
      }),
    )
  }

  for (const argv of [
    ['--filter', 'accordion'],
    ['styles', '--filter=accordion'],
  ]) {
    it.effect(`includes the filter's tag for ${argv.join(' ')}`, () =>
      Effect.gen(function* () {
        const result = yield* launch({
          argv,
          registered: { styles: filtered },
          index: taggedIndex,
        })

        assert.strictEqual(result.code, 0)
        assert.strictEqual(
          result.events[4],
          `${testCommand} --includeTags contract-accordion`,
        )
      }),
    )
  }

  it.effect('counts the targets when there are several', () =>
    Effect.gen(function* () {
      const result = yield* launch({ argv: ['styles', 'styles'] })

      assert.strictEqual(result.code, 0)
      assert.strictEqual(
        result.stdout.at(-1),
        '\n✓ 2/2 Storybook targets passed.',
      )
    }),
  )
})

describe('the command line', () => {
  for (const argv of [
    ['--filter'],
    ['--filter', ''],
    ['--filter', '-x'],
    ['--filter='],
    ['styles', '--filter'],
  ]) {
    it.effect(`refuses ${JSON.stringify(argv)}`, () =>
      Effect.gen(function* () {
        const result = yield* launch({ argv })

        assert.strictEqual(result.code, 1)
        assert.deepStrictEqual(result.events, [])
        assert.deepStrictEqual(result.stderr, [filterMessage])
      }),
    )
  }

  for (const name of ['nope', '--help', '--', 'toString']) {
    it.effect(`takes ${name} as an unknown target`, () =>
      Effect.gen(function* () {
        const result = yield* launch({ argv: [name] })

        assert.strictEqual(result.code, 1)
        assert.deepStrictEqual(result.events, [])
        assert.deepStrictEqual(result.stderr, [
          `\nStorybook target failed: Unknown Storybook target "${name}". Expected one of: styles`,
        ])
      }),
    )
  }

  it.effect('stops at the first failing target and still counts', () =>
    Effect.gen(function* () {
      const result = yield* launch({ argv: ['styles', 'nope', 'styles'] })

      assert.strictEqual(result.code, 1)
      assert.strictEqual(result.events.length, 6)
      assert.strictEqual(
        result.stdout.at(-1),
        '\n✓ 1/3 Storybook targets passed.',
      )
    }),
  )
})

describe('a failing run', () => {
  const failures: ReadonlyArray<{
    readonly name: string
    readonly options: Options
    readonly message: string
    readonly events: ReadonlyArray<string>
  }> = [
    {
      name: 'a build that exits non-zero',
      options: {
        answer: (line) => (line === builds[1] ? { exitCode: 2 } : undefined),
      },
      message: `${builds[1]} failed with exit code 2`,
      events: builds.slice(0, 2),
    },
    {
      name: 'a build ended by a signal',
      options: { answer: () => ({ signal: 'SIGKILL' }) },
      message: `${builds[0]} failed with signal SIGKILL`,
      events: builds.slice(0, 1),
    },
    {
      name: 'a command that cannot start',
      options: { answer: () => ({ missing: true }) },
      message: `Unable to start ${builds[0]}: spawn pnpm ENOENT`,
      events: builds.slice(0, 1),
    },
    {
      name: 'a missing static directory',
      options: { hasDirectory: false },
      message:
        'Target "styles" static directory "apps/storybook/storybook-static" is unavailable: ENOENT: access',
      events: builds,
    },
    {
      name: 'a missing index',
      options: { index: null },
      message: `Target "styles" has no readable built Storybook index at ${join(staticDirectory, 'index.json')}: ENOENT: readFileString`,
      events: builds,
    },
    {
      name: 'an index that is not JSON',
      options: { index: '{' },
      message: `Target "styles" has no readable built Storybook index at ${join(staticDirectory, 'index.json')}: ${parserMessage('{')}`,
      events: builds,
    },
    {
      name: 'a missing fixture story',
      options: { registered: { styles: filtered } },
      message:
        'Target "styles" registers fixtures whose story IDs are missing from the built catalog: accordion--open, accordion--closed',
      events: builds,
    },
    {
      name: 'an unregistered filter',
      options: { argv: ['--filter', 'accordion'] },
      message:
        'Target "styles" has no registered filter for story-id prefix "accordion". Known filters: (none)',
      events: builds,
    },
    {
      name: 'a filter that matches no fixture',
      options: {
        argv: ['--filter', 'tabs'],
        registered: { styles: filtered },
        index: taggedIndex,
      },
      message:
        'Target "styles" filter "tabs" does not match any registered fixture story ID.',
      events: builds,
    },
    {
      name: 'a fixture without the filter tag',
      options: {
        argv: ['--filter', 'accordion'],
        registered: { styles: filtered },
        index: JSON.stringify({
          stories: {
            'accordion--open': { tags: ['contract-accordion'] },
            'accordion--closed': {},
          },
        }),
      },
      message:
        'Target "styles" filter "accordion" maps to tag "contract-accordion", but these registered fixtures do not carry it: accordion--closed',
      events: builds,
    },
    {
      name: 'a port in use',
      options: { portInUse: true },
      message: 'port 6006 taken',
      events: builds,
    },
    {
      name: 'a failing test command, after which the server stops',
      options: {
        answer: (line) => (line === testCommand ? { exitCode: 1 } : undefined),
      },
      message: `${testCommand} failed with exit code 1`,
      events: [...builds, serveEvent, testCommand, 'stop'],
    },
  ]

  for (const { name, options, message, events } of failures) {
    it.effect(`exits 1 for ${name}`, () =>
      Effect.gen(function* () {
        const result = yield* launch(options)

        assert.strictEqual(result.code, 1)
        assert.deepStrictEqual(result.events, events)
        assert.strictEqual(result.stderr.length, 1)
        assert.strictEqual(
          result.stderr[0],
          `\nStorybook target failed: ${message}`,
        )
      }),
    )
  }

  it.effect('gives the server 30 seconds to become ready', () =>
    Effect.gen(function* () {
      const { run, events } = harness({ ready: false })
      const fiber = yield* Effect.forkChild(run)

      yield* TestClock.adjust('29 seconds')
      assert.deepStrictEqual(yield* TestConsole.errorLines, [])
      yield* TestClock.adjust('1 second')

      assert.strictEqual(yield* Fiber.join(fiber), 1)
      assert.deepStrictEqual(events, [...builds, serveEvent, 'stop'])
      assert.deepStrictEqual(yield* TestConsole.errorLines, [
        `\nStorybook target failed: Target "styles" catalog was not ready within 30 seconds at ${url}.`,
      ])
    }),
  )
})

/** A free port on 127.0.0.1, with a listener on it until the scope closes. */
const occupiedPort = Effect.acquireRelease(
  Effect.callback<ReturnType<typeof createServer>>((resume) => {
    const listener = createServer()
    listener.listen(0, '127.0.0.1', () => resume(Effect.succeed(listener)))
  }),
  (listener) => Effect.sync(() => listener.close()),
).pipe(Effect.map((listener) => (listener.address() as { port: number }).port))

const temporaryDirectory = Effect.acquireRelease(
  Effect.sync(() => mkdtempSync(join(tmpdir(), 'test-storybook-'))),
  (directory) =>
    Effect.sync(() => rmSync(directory, { recursive: true, force: true })),
)

describe('StaticServer.layer', () => {
  it.live('reports a port that is in use', () =>
    Effect.gen(function* () {
      const port = yield* occupiedPort
      const server = yield* StaticServer

      const error = yield* Effect.flip(
        server.serve({ name: 'styles', port, directory: root }),
      )

      assert.strictEqual(
        error.message,
        `Target "styles" port ${port} is already in use. Stop the existing process or choose another port.`,
      )
    }).pipe(Effect.provide(StaticServer.layer)),
  )

  it.live('serves the directory until its scope closes', () =>
    Effect.gen(function* () {
      const directory = yield* temporaryDirectory
      writeFileSync(join(directory, 'index.html'), '<p>ok</p>')
      // Freed when this inner scope closes, for the server to take.
      const port = yield* Effect.scoped(occupiedPort)
      const address = `http://127.0.0.1:${port}/`
      const server = yield* StaticServer

      yield* Effect.gen(function* () {
        yield* server.serve({ name: 'styles', port, directory })
        assert.isTrue(yield* server.probe(address))
      }).pipe(Effect.scoped)

      assert.isFalse(yield* server.probe(address))
    }).pipe(Effect.provide(StaticServer.layer)),
  )
})

describe('the script', () => {
  it('exits 1 for a filter without a value', () => {
    const result = spawnSync(process.execPath, [script, '--filter'], {
      encoding: 'utf8',
    })

    assert.strictEqual(result.status, 1)
    assert.strictEqual(result.stderr, `${filterMessage}\n`)
    assert.strictEqual(result.stdout, '')
  })

  for (const [signal, code] of [
    ['SIGINT', 130],
    ['SIGTERM', 143],
  ] as const) {
    it.live.skipIf(process.platform === 'win32')(
      `exits ${code} on ${signal}`,
      () =>
        Effect.gen(function* () {
          const directory = yield* temporaryDirectory
          // Stands in for the first build, which would otherwise really run.
          const pnpm = join(directory, 'pnpm')
          writeFileSync(pnpm, '#!/bin/sh\necho building\nexec sleep 60\n')
          chmodSync(pnpm, 0o755)
          const child = spawn(process.execPath, [script], {
            env: {
              ...process.env,
              PATH: `${directory}${delimiter}${process.env['PATH']}`,
            },
          })
          let stdout = ''
          let stderr = ''
          child.stderr.on('data', (chunk) => {
            stderr += chunk
          })

          const status = yield* Effect.callback<number | null>((resume) => {
            child.stdout.on('data', (chunk) => {
              stdout += chunk
              if (stdout.includes('building')) child.kill(signal)
            })
            child.on('close', (exit) => resume(Effect.succeed(exit)))
          })

          assert.strictEqual(status, code)
          assert.strictEqual(
            stderr,
            `\nReceived ${signal}; stopping Storybook processes.\n`,
          )
        }),
    )
  }
})
