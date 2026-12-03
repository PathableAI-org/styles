import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test, { after } from 'node:test'

import {
  FAMILIES,
  declarationErrors,
  enrolled,
  pagesAtRef,
  readPages,
  removedDeclarations,
} from './claims-declaration.mjs'

const scratch = mkdtempSync(join(tmpdir(), 'claims-declaration-'))
after(() => rmSync(scratch, { recursive: true, force: true }))

const fixturesRoot = join(scratch, 'fixtures')
mkdirSync(join(fixturesRoot, 'widget'), { recursive: true })
writeFileSync(
  join(fixturesRoot, 'widget', 'default.html'),
  '<div class="widget"><button id="first">One</button><button id="second">Two</button><span class="twin"></span><span class="twin"></span></div>',
)
writeFileSync(
  join(fixturesRoot, 'widget', 'checked.html'),
  '<div class="widget widget--checked"></div>',
)

/** A complete, valid declaration; `change` edits a copy of it. */
const declaration = (change = () => {}) => {
  const value = {
    states: [{ id: 'first-button', fixture: 'default', selector: '#first' }],
    regions: [{ id: 'the-box', fixture: 'checked', selector: '.widget' }],
    families: Object.fromEntries(
      FAMILIES.map(({ id }) => [id, { cases: ['default', 'first-button'] }]),
    ),
  }
  value.families.keyboard['focus-order'] = { default: ['#first', '#second'] }
  value.families['colour-alone'].cues = {
    default: 'A label.',
    'first-button': 'A label.',
  }
  value.families['text-contrast'] = { 'not-applicable': 'No text.' }
  change(value)
  return value
}

const page = (accessibility, kind = 'static') => ({
  slug: 'widget',
  data: { kind, accessibility },
})
const errorsOf = (change) =>
  declarationErrors(page(declaration(change)), { fixturesRoot })
const only = (errors, text) => {
  assert.equal(errors.length, 1, errors.join('\n'))
  assert.ok(errors[0].includes(text), errors[0])
  assert.ok(errors[0].startsWith('widget.md: '), errors[0])
}

test('lists the twelve families, each with its criteria', () => {
  assert.equal(FAMILIES.length, 12)
  for (const family of FAMILIES) {
    assert.ok(family.id && family.name && family.criteria)
    assert.equal(typeof family.checker, 'boolean')
  }
  assert.equal(FAMILIES.find((f) => f.id === 'keyboard').checker, true)
  assert.equal(FAMILIES.find((f) => f.id === 'forced-colours').checker, false)
})

test('a valid full declaration has no errors', () => {
  assert.deepEqual(
    errorsOf(() => {}),
    [],
  )
  assert.equal(enrolled(page(declaration())), true)
})

test('a page without a declaration is not enrolled and has no errors', () => {
  const plain = { slug: 'widget', data: { kind: 'static' } }
  assert.equal(enrolled(plain), false)
  assert.deepEqual(declarationErrors(plain, { fixturesRoot }), [])
})

test('rejects a declaration on a page that is not static', () => {
  only(
    declarationErrors(page(declaration(), 'token'), { fixturesRoot }),
    'only a static page',
  )
})

test('rejects a declaration that is not a mapping, an unknown key and missing families', () => {
  only(declarationErrors(page(['x']), { fixturesRoot }), 'must be a mapping')
  only(
    errorsOf((value) => {
      value.extra = true
    }),
    'unknown key "extra"',
  )
  only(
    errorsOf((value) => {
      delete value.families
    }),
    'missing "families"',
  )
})

test('rejects an unknown family', () => {
  only(
    errorsOf((value) => {
      value.families.sparkle = { cases: ['default'] }
    }),
    'unknown family "sparkle"',
  )
})

test('rejects a family neither claimed nor not applicable', () => {
  only(
    errorsOf((value) => {
      delete value.families['text-spacing']
    }),
    'family "text-spacing" is neither claimed nor marked not applicable',
  )
})

test('rejects an empty or whitespace reason, and a reason with cases', () => {
  for (const reason of ['', '   ']) {
    only(
      errorsOf((value) => {
        value.families['text-contrast'] = { 'not-applicable': reason }
      }),
      '"not-applicable" needs a non-empty reason',
    )
  }
  only(
    errorsOf((value) => {
      value.families['text-contrast'] = {
        'not-applicable': 'No text.',
        cases: ['default'],
      }
    }),
    'both "cases" and "not-applicable"',
  )
})

test('rejects reflow marked not applicable, whatever the reason', () => {
  for (const reason of ['Two-dimensional content.', 'two-dimensional', 'x']) {
    only(
      errorsOf((value) => {
        value.families.reflow = { 'not-applicable': reason }
      }),
      'reflow cannot be marked not applicable',
    )
  }
})

test('rejects empty cases and a case that is neither a fixture nor a state', () => {
  only(
    errorsOf((value) => {
      value.families.reflow = { cases: [] }
    }),
    '"cases" must be a non-empty list',
  )
  only(
    errorsOf((value) => {
      value.families.reflow = { cases: 'default' }
    }),
    '"cases" must be a non-empty list',
  )
  only(
    errorsOf((value) => {
      value.families.reflow = { cases: ['default', 'missing'] }
    }),
    'case "missing"',
  )
  only(
    errorsOf((value) => {
      value.families.reflow = { cases: ['the-box'] }
    }),
    'case "the-box"',
  )
})

test('accepts a state inside a fixture and rejects zero or two matches', () => {
  assert.deepEqual(
    errorsOf(() => {}),
    [],
  )
  only(
    errorsOf((value) => {
      value.states[0].selector = '.nothing'
    }),
    'state "first-button": selector ".nothing" must match exactly one element',
  )
  only(
    errorsOf((value) => {
      value.states[0].selector = '.twin'
    }),
    'it matches 2',
  )
  only(
    errorsOf((value) => {
      value.states[0].selector = '###'
    }),
    'not a valid selector',
  )
})

test('rejects a state whose fixture is missing, a bad or duplicate id, and an id equal to a fixture', () => {
  only(
    errorsOf((value) => {
      value.regions[0].fixture = 'ghost'
    }),
    'fixtures/widget/ghost.html does not exist',
  )
  only(
    errorsOf((value) => {
      value.states.push({
        id: 'First_Button',
        fixture: 'default',
        selector: '#second',
      })
    }),
    'kebab-case',
  )
  only(
    errorsOf((value) => {
      value.regions[0].id = 'first-button'
    }),
    'duplicate id',
  )
  only(
    errorsOf((value) => {
      value.regions[0].id = 'checked'
    }),
    'equals the fixture name "checked"',
  )
})

test('rejects a bad focus-order', () => {
  only(
    errorsOf((value) => {
      value.families.keyboard['focus-order'] = { checked: ['#a'] }
    }),
    '"focus-order" names "checked"',
  )
  only(
    errorsOf((value) => {
      value.families.keyboard['focus-order'] = { default: [] }
    }),
    'non-empty list of selectors',
  )
  only(
    errorsOf((value) => {
      value.families.keyboard['focus-order'] = { default: [1] }
    }),
    'non-empty list of selectors',
  )
  only(
    errorsOf((value) => {
      value.families.reflow['focus-order'] = { default: ['#a'] }
    }),
    'unknown key "focus-order"',
  )
})

test('rejects colour-alone without a cue for every case, with an empty cue or a cue for a non-case', () => {
  only(
    errorsOf((value) => {
      delete value.families['colour-alone'].cues
    }),
    'needs "cues"',
  )
  only(
    errorsOf((value) => {
      delete value.families['colour-alone'].cues['first-button']
    }),
    'case "first-button"',
  )
  only(
    errorsOf((value) => {
      value.families['colour-alone'].cues.default = ' '
    }),
    'case "default"',
  )
  only(
    errorsOf((value) => {
      value.families['colour-alone'].cues.checked = 'A tick.'
    }),
    'names "checked", which is not a case',
  )
  only(
    errorsOf((value) => {
      value.families.reflow.cues = {}
    }),
    'unknown key "cues"',
  )
})

// --- Removed declarations -------------------------------------------------

const claim = (...ids) => ({
  slug: 'widget',
  file: 'widget.md',
  data: {
    kind: 'static',
    accessibility: {
      families: Object.fromEntries(
        FAMILIES.map(({ id }) => [
          id,
          ids.includes(id) ? { cases: ['default'] } : { 'not-applicable': 'x' },
        ]),
      ),
    },
  },
})
const bare = { slug: 'widget', file: 'widget.md', data: { kind: 'static' } }

test('a removed declaration or page is an error', () => {
  only(removedDeclarations([claim('reflow')], [bare]), 'was removed')
  only(removedDeclarations([claim('reflow')], []), 'removed with the page')
})

test('a removed or turned-off family is an error', () => {
  only(
    removedDeclarations([claim('reflow', 'keyboard')], [claim('reflow')]),
    'family "keyboard"',
  )
})

test('a kept, added or never-declared claim is no error', () => {
  assert.deepEqual(
    removedDeclarations([claim('reflow')], [claim('reflow', 'keyboard')]),
    [],
  )
  assert.deepEqual(removedDeclarations([bare], [claim('reflow')]), [])
  assert.deepEqual(removedDeclarations([bare], []), [])
})

// --- Reading pages ----------------------------------------------------------

test('reads the pages of a directory and of a git ref', () => {
  const repo = join(scratch, 'repo')
  mkdirSync(join(repo, 'components'), { recursive: true })
  const write = (name, text) =>
    writeFileSync(join(repo, 'components', name), text)
  write('widget.md', '---\nname: Widget\nkind: static\n---\n\n# Widget\n')
  write('README.md', '# Not a page\n')
  const git = (...args) =>
    execFileSync('git', args, { cwd: repo, encoding: 'utf8' })
  git('init', '-q')
  git('add', '.')
  git(
    '-c',
    'user.name=t',
    '-c',
    'user.email=t@example.com',
    '-c',
    'commit.gpgsign=false',
    'commit',
    '-q',
    '-m',
    'x',
  )
  const expected = [
    {
      file: 'widget.md',
      slug: 'widget',
      data: { name: 'Widget', kind: 'static' },
    },
  ]
  assert.deepEqual(readPages(join(repo, 'components')), expected)
  assert.deepEqual(pagesAtRef('HEAD', repo), expected)
})
