import { assert, beforeAll, describe, it } from '@effect/vitest'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

import { renderTarget } from './write.ts'

/**
 * The Storybook output of the real accordion page (V-010): its stories mount
 * the JSX fixtures live from @pathableai/react, its code panel holds only JSX
 * and its docs page has the generated Behaviour section.
 */
const repoRoot = resolve(import.meta.dirname, '..', '..')

describe('component docs: the real accordion page in the Storybook', () => {
  let stories = ''
  let docs = ''

  beforeAll(async () => {
    const files = await renderTarget('storybook')
    stories = files.get('accordion.stories.tsx') ?? ''
    docs = files.get('accordion.mdx') ?? ''
  })

  const states = ['all-collapsed', 'bordered', 'default', 'multiple-open']

  it('writes a stories file with one story per fixture, named as the fixture', () => {
    assert.ok(stories, 'accordion.stories.tsx is generated')
    for (const state of states) {
      assert.ok(stories.includes(`name: "${state}"`), state)
    }
  })

  it('mounts each JSX fixture live from @pathableai/react', () => {
    assert.match(
      stories,
      /import \{ Accordion, AccordionItem \} from "@pathableai\/react"/u,
    )
    assert.match(stories, /createRoot\(container\)/u)
    assert.strictEqual(stories.match(/mount\(\s*"[a-z-]+",/gu)?.length, 4)
    for (const state of states) {
      const fixture = readFileSync(
        join(repoRoot, 'fixtures', 'accordion', `${state}.jsx`),
        'utf8',
      )
      const id = /id="(accordion-[a-z]+-eligibility)"/u.exec(fixture)?.[1]
      assert.isDefined(id)
      assert.ok(stories.includes(`id="${id}"`), `${state} renders ${id}`)
    }
  })

  it("writes each example as an expression, without the fixture's leading semicolon", () => {
    assert.ok(!/mount\(\s*"[a-z-]+",\s*;/u.test(stories))
    assert.strictEqual(
      stories.match(/mount\(\s*"[a-z-]+",\s*<Accordion/gu)?.length,
      4,
    )
  })

  it('exports the example elements, outside the stories, for the conformance stories', () => {
    assert.match(stories, /excludeStories: \['examples'\]/u)
    assert.match(
      stories,
      /export const examples: Record<string, React\.ReactElement> = \{/u,
    )
    for (const state of states) {
      assert.match(stories, new RegExp(`^ {2}"${state}": \\($`, 'mu'))
    }
  })

  it('exports, for each state, the same JSX as its story renders', () => {
    const squash = (text: string) => text.replace(/\s+/gu, ' ').trim()
    for (const state of states) {
      const inline = new RegExp(
        `mount\\(\\s*"${state}",\\s*([\\s\\S]*?)\\s*\\),\\s*parameters:`,
        'u',
      ).exec(stories)
      const exported = new RegExp(
        `^ {2}"${state}": \\(\\n([\\s\\S]*?)\\n {2}\\),`,
        'mu',
      ).exec(stories)
      assert.ok(inline && exported, `${state} has both copies`)
      assert.strictEqual(
        squash(exported[1] ?? ''),
        squash(inline[1] ?? ''),
        state,
      )
    }
  })

  it('shows only JSX in the code panel, with no HTML and no class name', () => {
    const panels = [
      ...stories.matchAll(/componentDocs: \{([\s\S]*?)\n {4}\}/gu),
    ]
    assert.strictEqual(panels.length, 4)
    for (const [, panel] of panels) {
      assert.isDefined(panel)
      assert.match(panel, /^\s*react: "/u)
      assert.ok(!/\bhtml:/u.test(panel))
      const literal = /react: ("(?:[^"\\]|\\.)*")/u.exec(panel)?.[1]
      assert.isDefined(literal)
      const code = JSON.parse(literal) as string
      assert.match(code, /^import \{ Accordion, AccordionItem \}/u)
      assert.ok(!code.includes('pathable-'))
      assert.ok(!/\bclass=/u.test(code))
    }
  })

  it('has the generated Behaviour section on the docs page', () => {
    assert.ok(docs.includes('### Behaviour'))
    assert.ok(docs.includes('#### Scenarios'))
    assert.ok(docs.includes('#### Invariants'))
    assert.ok(!docs.includes('<!-- behaviour -->'))
    assert.ok(docs.includes('`@pathableai/react` is public and interactive'))
  })
})
