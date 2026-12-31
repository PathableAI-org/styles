import { assert, describe, expect, it } from '@effect/vitest'

import { reactOnlyOutputProblems } from './react-only.ts'

const problems = (
  text: string,
  file = 'widget.md',
  internalClasses = ['pathable-x'],
) => reactOnlyOutputProblems({ file, slug: 'widget', text, internalClasses })

describe('reactOnlyOutputProblems', () => {
  it('passes clean output', () => {
    const text = [
      '| Axis | Value | React | What it is for |',
      '| --- | --- | --- | --- |',
      '| size | `large` | `size="large"` | Bigger. |',
      '',
      '```jsx',
      '<Widget size="large" />',
      '```',
      '',
    ].join('\n')
    expect(problems(text)).toStrictEqual([])
  })

  it('fails a table with a Class column and names the file', () => {
    const text = [
      '| Axis | Value | Class | React | What it is for |',
      '| --- | --- | --- | --- | --- |',
      '| size | `large` | none | `size="large"` | Bigger. |',
      '',
    ].join('\n')
    const [problem, ...rest] = problems(text, 'react/widget.md')
    assert.strictEqual(rest.length, 0)
    assert.isDefined(problem)
    assert.match(problem, /^react\/widget\.md /u)
    assert.match(problem, /prints no Class column/u)
  })

  it('does not take a Class cell in a code block or another column for a column', () => {
    const text = [
      '| Axis | Classification |',
      '| --- | --- |',
      '| a | b |',
      '',
      '```md',
      '| Axis | Class |',
      '| --- | --- |',
      '```',
      '',
    ].join('\n')
    expect(problems(text)).toStrictEqual([])
  })

  it('fails an internal class inside a fenced code block, not in prose', () => {
    const text =
      'The class pathable-x is prose.\n\n```jsx\n<div className="pathable-x" />\n```\n'
    const [problem, ...rest] = problems(text)
    assert.strictEqual(rest.length, 0)
    assert.isDefined(problem)
    assert.match(
      problem,
      /widget\.md names the internal class pathable-x in a jsx code block/u,
    )
  })

  it('does not take a longer class name for the internal class', () => {
    const text = '```jsx\n<div className="pathable-x-y" />\n```\n'
    expect(problems(text)).toStrictEqual([])
  })

  it('fails an internal class in the componentDocs source of a story', () => {
    const text = [
      'export const Default = {',
      '  parameters: {',
      '    componentDocs: {',
      `      react: ${JSON.stringify('<div className="pathable-x" />')},`,
      '    },',
      '  },',
      '}',
      '',
    ].join('\n')
    const [problem, ...rest] = problems(text, 'widget.stories.ts')
    assert.strictEqual(rest.length, 0)
    assert.isDefined(problem)
    assert.match(problem, /pathable-x in a Storybook story react source/u)
    expect(
      problems(text.replace('pathable-x', 'pathable-y'), 'widget.stories.ts'),
    ).toStrictEqual([])
  })

  it('reads the Markdown blocks of a Storybook page', () => {
    const table = '| Axis | Class |\n| --- | --- |\n| a | b |\n'
    const text = `import x from 'y'\n\n<Markdown>{${JSON.stringify(table)}}</Markdown>\n`
    const [problem, ...rest] = problems(text, 'widget.mdx')
    assert.strictEqual(rest.length, 0)
    assert.isDefined(problem)
    assert.match(problem, /^widget\.mdx has a table with a Class column/u)
    expect(
      problems(text.replace('Class', 'React'), 'widget.mdx'),
    ).toStrictEqual([])
  })
})
