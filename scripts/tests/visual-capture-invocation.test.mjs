import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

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
} from '../visual-capture/invocation.mjs'

describe('resolveRevisions', () => {
  it('keeps explicit revisions', () => {
    assert.deepEqual(resolveRevisions({ base: 'a', head: 'b', dirty: true }), {
      base: 'a',
      head: 'b',
      source: 'explicit',
    })
  })
  it('snapshots a dirty working tree against HEAD', () => {
    assert.deepEqual(resolveRevisions({ dirty: true }), {
      base: 'HEAD',
      head: WORKING_TREE,
      source: 'working-tree',
    })
  })
  it('compares the last commit when the tree is clean', () => {
    assert.deepEqual(resolveRevisions({ dirty: false }), {
      base: 'HEAD~1',
      head: 'HEAD',
      source: 'last-commit',
    })
  })
  it('rejects exactly one revision', () => {
    assert.throws(() => resolveRevisions({ base: 'a', dirty: false }), /both/)
    assert.throws(() => resolveRevisions({ head: 'b', dirty: true }), /both/)
  })
})

describe('isInside', () => {
  it('accepts equal and descendant paths', () => {
    assert.equal(isInside('/repo', '/repo'), true)
    assert.equal(isInside('/repo/out/a', '/repo'), true)
  })
  it('rejects a sibling with a shared prefix and a parent', () => {
    assert.equal(isInside('/repo-other', '/repo'), false)
    assert.equal(isInside('/', '/repo'), false)
  })
  it('treats names that merely start with dots as inside', () => {
    assert.equal(isInside('/repo/..captures', '/repo'), true)
    assert.equal(isInside('/repo/...x', '/repo'), true)
    assert.equal(isInside('/repo/../x', '/repo'), false)
  })
  it('resolves relative segments', () => {
    assert.equal(isInside('/repo/a/../../tmp', '/repo'), false)
    assert.equal(isInside('/tmp/../repo/x', '/repo'), true)
  })
})

describe('isOutputInsideRepo', () => {
  const links = new Map([['/tmp/link', '/repo/inside']])
  const realpath = (path) => {
    if (links.has(path)) return links.get(path)
    if (path === '/repo' || path === '/tmp' || path === '/repo/inside')
      return path
    throw new Error('ENOENT')
  }
  it('refuses a path under a symlink into the repository', () => {
    assert.equal(
      isOutputInsideRepo('/tmp/link/new/dir', '/repo', realpath),
      true,
    )
  })
  it('refuses a missing path under the repository', () => {
    assert.equal(isOutputInsideRepo('/repo/out', '/repo', realpath), true)
  })
  it('allows a path outside the repository', () => {
    assert.equal(isOutputInsideRepo('/tmp/out', '/repo', realpath), false)
  })
})

describe('expandFixtureRequests', () => {
  const ids = ['alert/a.html', 'button/default.html', 'button/primary.html']
  it('expands a folder, sorted', () => {
    assert.deepEqual(expandFixtureRequests(['button'], ids), {
      fixtures: ['button/default.html', 'button/primary.html'],
      unknown: [],
    })
  })
  it('accepts files and removes duplicates', () => {
    assert.deepEqual(
      expandFixtureRequests(['button/primary.html', 'button', 'alert'], ids)
        .fixtures,
      ['alert/a.html', 'button/default.html', 'button/primary.html'],
    )
  })
  it('names unknown requests', () => {
    assert.deepEqual(expandFixtureRequests(['nope', 'button/x.html'], ids), {
      fixtures: [],
      unknown: ['nope', 'button/x.html'],
    })
  })
  it('checks the request shape', () => {
    assert.equal(isFixtureRequest('button'), true)
    assert.equal(isFixtureRequest('button/default.html'), true)
    assert.equal(isFixtureRequest('a/b/c.html'), false)
    assert.equal(isFixtureRequest('button/default'), false)
  })
})

describe('chooseViewports', () => {
  it('returns all viewports by default', () => {
    assert.deepEqual(chooseViewports([]), ['mobile', 'tablet', 'desktop'])
  })
  it('narrows in canonical order', () => {
    assert.deepEqual(chooseViewports(['desktop', 'mobile']), [
      'mobile',
      'desktop',
    ])
  })
  it('rejects an unknown name', () => {
    assert.throws(() => chooseViewports(['watch']), /watch/)
  })
})

describe('selectionDifference', () => {
  const all = ['mobile', 'tablet', 'desktop']
  it('is null when the selection matches', () => {
    assert.equal(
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
      }),
      /at mobile/,
    )
  })
  it('counts fixtures not captured and added', () => {
    const line = selectionDifference({
      automatic: ['a/1.html', 'a/2.html', 'a/3.html'],
      captured: ['a/1.html', 'b/1.html'],
      viewports: all,
    })
    assert.match(line, /captured 2 fixture file\(s\)/)
    assert.match(line, /has 3 \(2 not captured, 1 added\)/)
  })
})

describe('parseCaptureArgs', () => {
  it('defaults every option', () => {
    assert.deepEqual(
      { ...parseCaptureArgs([]) },
      {
        fixture: [],
        viewport: [],
        classify: false,
      },
    )
  })
  it('accepts every supported option', () => {
    assert.deepEqual(
      {
        ...parseCaptureArgs([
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
    assert.throws(() => parseCaptureArgs(['--only']), /Unknown option '--only'/)
    assert.throws(
      () => parseCaptureArgs(['--clean']),
      /Unknown option '--clean'/,
    )
  })
})
