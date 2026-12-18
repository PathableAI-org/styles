import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  BUDGET_MINUTES,
  renderSummary,
  summarize,
} from './mutation-summary.mjs'

const mutant = (
  status,
  line,
  mutatorName = 'ConditionalExpression',
  replacement = 'true',
) => ({
  id: String(line),
  status,
  mutatorName,
  replacement,
  location: { start: { line, column: 1 }, end: { line, column: 5 } },
})

const report = {
  files: {
    'packages/react/src/components/Accordion/Accordion.tsx': {
      mutants: [
        mutant('Killed', 1),
        mutant('Killed', 2),
        mutant('Timeout', 3),
        mutant('Survived', 40, 'StringLiteral', '""'),
        mutant('NoCoverage', 9),
        mutant('RuntimeError', 5),
        mutant('Ignored', 6),
      ],
    },
    'packages/react/src/components/Accordion/AccordionPanel.tsx': {
      mutants: [mutant('Survived', 7, 'BooleanLiteral', 'false')],
    },
  },
}

test('scores detected mutants of those that count, leaving out errors and ignored', () => {
  const { score, counts } = summarize(report)
  // 3 detected of 3 + 2 survived + 1 no coverage = 6
  assert.equal(score, 50)
  assert.deepEqual(counts, {
    killed: 2,
    survived: 2,
    timeout: 1,
    noCoverage: 1,
    errors: 1,
    ignored: 1,
  })
})

test('lists every surviving mutant with file, line, mutator and replacement', () => {
  const text = renderSummary(report, 60)
  assert.match(text, /Accordion\.tsx:40` StringLiteral: `""`/)
  assert.match(text, /AccordionPanel\.tsx:7` BooleanLiteral: `false`/)
  assert.match(text, /Accordion\.tsx:9` ConditionalExpression/)
  assert.match(text, /Mutation score: 50\.00%/)
  assert.match(text, /Killed: 2/)
  assert.match(text, /No coverage: 1/)
  assert.match(text, /Errors: 1/)
})

test('reports a run within the budget', () => {
  assert.match(
    renderSummary(report, BUDGET_MINUTES * 60),
    /20\.0 minutes, within the 20-minute budget/,
  )
})

test('reports a run over the budget', () => {
  assert.match(
    renderSummary(report, BUDGET_MINUTES * 60 + 1),
    /minutes, over the 20-minute budget/,
  )
})

test('says so when no mutant survived or there are no mutants', () => {
  const text = renderSummary({ files: {} }, 1)
  assert.match(text, /Mutation score: none/)
  assert.match(text, /None\./)
})
