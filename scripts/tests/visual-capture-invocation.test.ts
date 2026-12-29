import { assert, describe, it } from '@effect/vitest'
import { Result } from 'effect'

import {
  WORKING_TREE,
  chooseViewports,
  expandFixtureRequests,
  isFixtureRequest,
  isInside,
  isOutputInsideRepo,
  parseCaptureArgs,
  resolveRevisions,
  selectionDifference,
} from '../visual-capture/invocation.ts'

/** Assert the result failed with that tagged error and message. */
const assertFails = (
  result: Result.Result<unknown, { _tag: string; message: string }>,
  tag: string,
  message: RegExp,
) => {
  if (Result.isSuccess(result)) assert.fail(`expected ${tag}`)
  assert.strictEqual(result.failure._tag, tag)
  assert.match(result.failure.message, message)
}

const parsed = (argv: ReadonlyArray<string>) =>
  Result.getOrThrow(parseCaptureArgs(argv))

describe('resolveRevisions', () => {
  it('keeps explicit revisions', () => {
    assert.deepStrictEqual(
      Result.getOrThrow(
        resolveRevisions({ base: 'a', head: 'b', dirty: true }),
      ),
      {
        base: 'a',
        head: 'b',
        source: 'explicit',
      },
    )
  })
  it('snapshots a dirty working tree against HEAD', () => {
    assert.deepStrictEqual(
      Result.getOrThrow(resolveRevisions({ dirty: true })),
      {
        base: 'HEAD',
        head: WORKING_TREE,
        source: 'working-tree',
      },
    )
  })
  it('compares the last commit when the tree is clean', () => {
    assert.deepStrictEqual(
      Result.getOrThrow(resolveRevisions({ dirty: false })),
      {
        base: 'HEAD~1',
        head: 'HEAD',
        source: 'last-commit',
      },
    )
  })
  it('rejects exactly one revision', () => {
    assertFails(
      resolveRevisions({ base: 'a', dirty: false }),
      'RevisionPairError',
      /both/,
    )
    assertFails(
      resolveRevisions({ head: 'b', dirty: true }),
      'RevisionPairError',
      /both/,
    )
  })
})

describe('isInside', () => {
  it('accepts equal and descendant paths', () => {
    assert.strictEqual(isInside('/repo', '/repo'), true)
    assert.strictEqual(isInside('/repo/out/a', '/repo'), true)
  })
  it('rejects a sibling with a shared prefix and a parent', () => {
    assert.strictEqual(isInside('/repo-other', '/repo'), false)
    assert.strictEqual(isInside('/', '/repo'), false)
  })
  it('treats names that merely start with dots as inside', () => {
    assert.strictEqual(isInside('/repo/..captures', '/repo'), true)
    assert.strictEqual(isInside('/repo/...x', '/repo'), true)
    assert.strictEqual(isInside('/repo/../x', '/repo'), false)
  })
  it('resolves relative segments', () => {
    assert.strictEqual(isInside('/repo/a/../../tmp', '/repo'), false)
    assert.strictEqual(isInside('/tmp/../repo/x', '/repo'), true)
  })
})

describe('isOutputInsideRepo', () => {
  const links = new Map([['/tmp/link', '/repo/inside']])
  const realpath = (path: string) => {
    const target = links.get(path)
    if (target !== undefined) return target
    if (path === '/repo' || path === '/tmp' || path === '/repo/inside')
      return path
    throw new Error('ENOENT')
  }
  it('refuses a path under a symlink into the repository', () => {
    assert.strictEqual(
      isOutputInsideRepo('/tmp/link/new/dir', '/repo', realpath),
      true,
    )
  })
  it('refuses a missing path under the repository', () => {
    assert.strictEqual(isOutputInsideRepo('/repo/out', '/repo', realpath), true)
  })
  it('allows a path outside the repository', () => {
    assert.strictEqual(isOutputInsideRepo('/tmp/out', '/repo', realpath), false)
  })
})

describe('expandFixtureRequests', () => {
  const ids = ['alert/a.html', 'button/default.html', 'button/primary.html']
  it('expands a folder, sorted', () => {
    assert.deepStrictEqual(expandFixtureRequests(['button'], ids), {
      fixtures: ['button/default.html', 'button/primary.html'],
      unknown: [],
    })
  })
  it('accepts files and removes duplicates', () => {
    assert.deepStrictEqual(
      expandFixtureRequests(['button/primary.html', 'button', 'alert'], ids)
        .fixtures,
      ['alert/a.html', 'button/default.html', 'button/primary.html'],
    )
  })
  it('names unknown requests', () => {
    assert.deepStrictEqual(
      expandFixtureRequests(['nope', 'button/x.html'], ids),
      {
        fixtures: [],
        unknown: ['nope', 'button/x.html'],
      },
    )
  })
  it('checks the request shape', () => {
    assert.strictEqual(isFixtureRequest('button'), true)
    assert.strictEqual(isFixtureRequest('button/default.html'), true)
    assert.strictEqual(isFixtureRequest('a/b/c.html'), false)
    assert.strictEqual(isFixtureRequest('button/default'), false)
  })
})

describe('chooseViewports', () => {
  it('returns all viewports by default', () => {
    assert.deepStrictEqual(Result.getOrThrow(chooseViewports([])), [
      'mobile',
      'tablet',
      'desktop',
    ])
  })
  it('narrows in canonical order', () => {
    assert.deepStrictEqual(
      Result.getOrThrow(chooseViewports(['desktop', 'mobile'])),
      ['mobile', 'desktop'],
    )
  })
  it('rejects an unknown name', () => {
    assertFails(chooseViewports(['watch']), 'UnknownViewportError', /watch/)
  })
})

describe('selectionDifference', () => {
  const all = ['mobile', 'tablet', 'desktop']
  it('is null when the selection matches', () => {
    assert.strictEqual(
      selectionDifference({
        automatic: ['a/b.html'],
        captured: ['a/b.html'],
        viewports: all,
      }),
      null,
    )
  })
  it('reports narrowed viewports', () => {
    assert.match(
      selectionDifference({
        automatic: ['a/b.html'],
        captured: ['a/b.html'],
        viewports: ['mobile'],
      }) ?? '',
      /at mobile/,
    )
  })
  it('counts fixtures not captured and added', () => {
    const line = selectionDifference({
      automatic: ['a/1.html', 'a/2.html', 'a/3.html'],
      captured: ['a/1.html', 'b/1.html'],
      viewports: all,
    })
    assert.match(line ?? '', /captured 2 fixture file\(s\)/)
    assert.match(line ?? '', /has 3 \(2 not captured, 1 added\)/)
  })
})

describe('parseCaptureArgs', () => {
  it('defaults every option', () => {
    assert.deepStrictEqual(
      { ...parsed([]) },
      {
        fixture: [],
        viewport: [],
        classify: false,
      },
    )
  })
  it('accepts every supported option', () => {
    assert.deepStrictEqual(
      {
        ...parsed([
          '--base',
          'a',
          '--head',
          'b',
          '--out',
          '/tmp/x',
          '--fixture',
          'button',
          '--fixture',
          'card/basic.html',
          '--viewport',
          'mobile',
          '--viewport',
          'desktop',
          '--classify',
        ]),
      },
      {
        base: 'a',
        head: 'b',
        out: '/tmp/x',
        fixture: ['button', 'card/basic.html'],
        viewport: ['mobile', 'desktop'],
        classify: true,
      },
    )
  })
  it('rejects the removed --only and --clean options', () => {
    assertFails(
      parseCaptureArgs(['--only']),
      'CaptureArgumentsError',
      /Unknown option '--only'/,
    )
    assertFails(
      parseCaptureArgs(['--clean']),
      'CaptureArgumentsError',
      /Unknown option '--clean'/,
    )
  })
})
