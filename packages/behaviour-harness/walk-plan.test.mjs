import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  addedKeys,
  countSequences,
  drawConfiguration,
  mulberry32,
  pressableButtonNames,
  randomRunCount,
  sequences,
  tooltipOwners,
  walkGrowing,
  walkKeys,
  walkNeeds,
} from './walk-plan.mjs'
import { createRunner } from './runner.mjs'

const choices = { examples: ['A', 'B'], maxPanels: 5 }

function draw(seed, runs = 8) {
  const random = mulberry32(seed)
  return Array.from({ length: runs }, () => drawConfiguration(random, choices))
}

describe('sequences', () => {
  it('is exhaustive: the count is the sum of alphabet^k for k = 1..length', () => {
    const alphabet = ['a', 'b', 'c']
    for (const length of [1, 2, 3, 4]) {
      const all = [...sequences(alphabet, length)]
      const expected = Array.from(
        { length },
        (_, index) => alphabet.length ** (index + 1),
      ).reduce((sum, each) => sum + each, 0)
      assert.equal(all.length, expected)
      assert.equal(countSequences(alphabet.length, length), expected)
      assert.equal(new Set(all.map((each) => each.join(','))).size, expected)
    }
  })

  it('orders sequences by length, then by the alphabet order', () => {
    const all = [...sequences(['a', 'b'], 3)].map((each) => each.join(''))
    assert.deepEqual(all, [
      'a',
      'b',
      'aa',
      'ab',
      'ba',
      'bb',
      'aaa',
      'aab',
      'aba',
      'abb',
      'baa',
      'bab',
      'bba',
      'bbb',
    ])
  })

  it('yields nothing for an empty alphabet', () => {
    assert.deepEqual([...sequences([], 3)], [])
  })
})

describe('random configurations (V-009)', () => {
  it('give the same configurations for the same seed and bounds', () => {
    assert.deepEqual(draw(42), draw(42))
  })

  it('give different configurations for different seeds', () => {
    assert.notDeepEqual(draw(1), draw(2))
  })

  it('stay within the bounds', () => {
    for (const { example, panels, open } of draw(7, 200)) {
      assert.ok(choices.examples.includes(example))
      assert.ok(panels >= 1 && panels <= choices.maxPanels)
      for (const section of open) assert.ok(section >= 1 && section <= panels)
    }
  })
})

it('an example with a maxOpen limit never draws more open panels', () => {
  const random = mulberry32(7)
  for (let run = 0; run < 200; run += 1) {
    const drawn = drawConfiguration(random, {
      examples: ['Single', 'Multiple'],
      maxPanels: 5,
      maxOpen: { Single: 1 },
    })
    if (drawn.example === 'Single') assert.ok(drawn.open.length <= 1)
  }
})

/** A node as CDP's `Accessibility.getFullAXTree` gives it. */
const node = (role, name, properties, ignored = false) => ({
  ignored,
  role: { value: role },
  name: { value: name },
  properties: properties.map((property) => ({ name: property })),
})

describe('pressableButtonNames', () => {
  it('names each button with a pressed or expanded property, in tree order', () => {
    assert.deepEqual(
      pressableButtonNames([
        node('button', 'Bold', ['focusable', 'pressed']),
        node('button', 'Section 1', ['expanded']),
        node('button', 'Menu', ['expanded', 'pressed']),
      ]),
      ['Bold', 'Section 1', 'Menu'],
    )
  })

  it('leaves out ignored nodes, other roles and buttons with neither property', () => {
    assert.deepEqual(
      pressableButtonNames([
        node('button', 'Hidden', ['pressed'], true),
        node('checkbox', 'Check', ['pressed']),
        node('combobox', 'Choose', ['expanded']),
        node('button', 'Plain', ['focusable']),
        { ignored: false },
      ]),
      [],
    )
  })
})

/**
 * A node with a place in the tree, as CDP gives `nodeId` and `parentId`, and
 * the DOM node it stands for.
 */
const inTree = (nodeId, parentId, role, name, ignored = false) => ({
  ...node(role, name, ['focusable'], ignored),
  nodeId,
  parentId,
  backendDOMNodeId: Number(nodeId),
})

describe('pressableButtonNames for sort buttons', () => {
  it('names a button inside a thead th, through ignored and generic nodes', () => {
    assert.deepEqual(
      pressableButtonNames(
        [
          inTree('1', undefined, 'columnheader', 'Name'),
          inTree('2', '1', 'button', 'Name'),
          inTree('3', undefined, 'columnheader', 'Age'),
          inTree('4', '3', 'none', '', true),
          inTree('5', '4', 'generic', ''),
          inTree('6', '5', 'button', 'Age'),
        ],
        [1, 3],
      ),
      ['Name', 'Age'],
    )
  })

  it('leaves out a button under a columnheader that is no thead th', () => {
    assert.deepEqual(
      pressableButtonNames(
        [
          inTree('1', undefined, 'grid', ''),
          inTree('2', '1', 'columnheader', 'Name'),
          inTree('3', '2', 'button', 'Name'),
        ],
        [9],
      ),
      [],
    )
  })

  it('leaves out a plain button outside a header cell', () => {
    assert.deepEqual(
      pressableButtonNames(
        [
          inTree('1', undefined, 'table', ''),
          inTree('2', '1', 'columnheader', 'Name'),
          inTree('3', '1', 'cell', ''),
          inTree('4', '3', 'button', 'Delete'),
          inTree('5', undefined, 'rowheader', 'Ana'),
          inTree('6', '5', 'button', 'Open'),
        ],
        [2],
      ),
      [],
    )
  })

  it('leaves out an ignored button inside a thead th', () => {
    assert.deepEqual(
      pressableButtonNames(
        [
          inTree('1', undefined, 'columnheader', 'Name'),
          inTree('2', '1', 'button', 'Name', true),
        ],
        [1],
      ),
      [],
    )
  })

  it('names a sort button that also has a pressed property once', () => {
    assert.deepEqual(
      pressableButtonNames(
        [
          inTree('1', undefined, 'columnheader', 'Name'),
          {
            ...node('button', 'Name', ['pressed']),
            nodeId: '2',
            parentId: '1',
          },
        ],
        [1],
      ),
      ['Name'],
    )
  })
})

describe('randomRunCount', () => {
  it('is the bounded number of runs for a configurable target', () => {
    assert.equal(randomRunCount({ configurable: true }, { runs: 5 }), 5)
  })

  it('is none for a target that is not configurable', () => {
    assert.equal(randomRunCount({ configurable: false }, { runs: 5 }), 0)
    assert.equal(randomRunCount({}, { runs: 5 }), 0)
  })
})

describe('walkNeeds', () => {
  const { match } = createRunner()
  const needs = (steps, background = []) =>
    walkNeeds(
      [
        {
          background: background.map((text) => ({ text })),
          steps: steps.map((text) => ({ text })),
        },
      ],
      match,
    )

  it('needs nothing for steps with no Escape, hover or narrow example', () => {
    assert.deepEqual(
      needs([
        'the "A" example',
        'I press Enter',
        'I hover over the "Saves" tooltip',
        'I press the "Escape" button',
      ]),
      { escape: false, hover: false, narrow: new Set() },
    )
  })

  it('needs Escape for any key step that presses it', () => {
    for (const step of [
      'I press Escape',
      'I press Escape on the "A" button',
      'I press Escape on the "A" link',
    ]) {
      assert.equal(needs([step]).escape, true, step)
    }
  })

  it('needs hovers for a button or link hover', () => {
    assert.equal(needs(['I hover over the "A" button']).hover, true)
    assert.equal(needs(['I hover over the "A" link']).hover, true)
  })

  it('names each narrow example, Background included', () => {
    assert.deepEqual(
      needs(
        ['the "B" example at a narrow viewport'],
        ['the "A" example at a narrow viewport'],
      ).narrow,
      new Set(['A', 'B']),
    )
  })
})

describe('walkGrowing', () => {
  const grow = async (play) => {
    const tried = []
    const failure = await walkGrowing(['a'], 3, async (sequence) => {
      tried.push(sequence.join(''))
      return play(sequence.join(''))
    })
    return { tried, failure }
  }

  it('takes each next action from the state reached, shortest first', async () => {
    const alphabets = { a: ['a', 'b'], aa: ['c'], ab: [] }
    const { tried, failure } = await grow((key) => ({
      alphabet: alphabets[key],
    }))
    assert.equal(failure, null)
    assert.deepEqual(tried, ['a', 'aa', 'ab', 'aac'])
  })

  it('stops at the first failure', async () => {
    const { tried, failure } = await grow((key) =>
      key === 'aa' ? { failure: 'bad' } : { alphabet: ['a', 'b'] },
    )
    assert.equal(failure, 'bad')
    assert.deepEqual(tried, ['a', 'aa'])
  })
})

describe('dialog openers and tooltip owners', () => {
  const node = (id, role, extra) => ({
    backendDOMNodeId: id,
    role: { value: role },
    name: { value: `n${id}` },
    ...extra,
  })

  it('presses a button that controls a dialog, with no state of its own', () => {
    const nodes = [node(1, 'button'), node(2, 'button'), node(3, 'link')]
    assert.deepEqual(pressableButtonNames(nodes, [], [2, 3]), ['n2'])
  })

  it('hovers over each shown button or link a tooltip describes', () => {
    const nodes = [
      node(1, 'button'),
      node(2, 'link'),
      node(3, 'textbox'),
      node(4, 'button', { ignored: true }),
      node(5, 'button'),
    ]
    assert.deepEqual(tooltipOwners(nodes, [1, 2, 3, 4]), [
      { role: 'button', name: 'n1' },
      { role: 'link', name: 'n2' },
    ])
  })
})

describe('walkKeys', () => {
  const tags = (...names) => names.map((name) => ({ name }))

  it('reads the keys of the @walk-keys tag in order', () => {
    assert.deepEqual(
      walkKeys(tags('@target:a', '@walk-keys:ArrowRight,ArrowDown')),
      ['ArrowRight', 'ArrowDown'],
    )
  })

  it('joins the keys of every tag in written order without repeats', () => {
    assert.deepEqual(
      walkKeys(tags('@walk-keys:End,Home,End', '@walk-keys:ArrowUp,Home')),
      ['End', 'Home', 'ArrowUp'],
    )
  })

  it('adds no key to a feature without the tag', () => {
    assert.deepEqual(walkKeys(tags('@target:a', '@walk-keysish')), [])
  })
})

describe('addedKeys', () => {
  it('adds a declared Escape once when a step presses Escape too', () => {
    assert.deepEqual(addedKeys({ escape: true, keys: ['End', 'Escape'] }), [
      'Escape',
      'End',
    ])
  })

  it('keeps a declared Escape that no step presses in its written place', () => {
    assert.deepEqual(addedKeys({ escape: false, keys: ['End', 'Escape'] }), [
      'End',
      'Escape',
    ])
  })

  it('adds Escape when a step presses it and none is declared', () => {
    assert.deepEqual(addedKeys({ escape: true, keys: [] }), ['Escape'])
  })
})
