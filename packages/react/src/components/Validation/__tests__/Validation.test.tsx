import { createRequire } from 'node:module'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Validation, type ValidationProps } from '../Validation'

interface FixtureReader {
  readFixtures(
    dir: undefined,
    options: { folders: string[] },
  ): { fixtures: Map<string, { source: string }> }[]
}

// The fixtures package is plain JavaScript without declarations.
const { readFixtures } = createRequire(import.meta.url)(
  '@pathableai/fixtures',
) as FixtureReader

const [{ fixtures }] = readFixtures(undefined, { folders: ['validation'] })

/** Elements, attributes and words, with IDs named by order of appearance. */
function comparable(html: string): string {
  const template = document.createElement('template')
  template.innerHTML = html.replace(/<!--[\s\S]*?-->/g, '')
  const elements = [...template.content.querySelectorAll('*')]
  const ids = new Map<string, string>()
  for (const element of elements) {
    if (element.id) ids.set(element.id, `id-${String(ids.size + 1)}`)
  }
  const walk = (node: Node): string => {
    if (!(node instanceof Element)) return node.textContent ?? ''
    const attributes = [...node.attributes]
      .map(({ name, value }) => `${name}="${ids.get(value) ?? value}"`)
      .sort()
    const children = [...node.childNodes].map(walk).join('')
    return `<${node.localName} ${attributes.join(' ')}>${children}</>`
  }
  return walk(template.content.firstElementChild as Element)
    .replace(/\s+/g, ' ')
    .replace(/> /g, '>')
    .replace(/ </g, '<')
}

const fixture = (state: string) => comparable(fixtures.get(state)?.source ?? '')

const props = {
  id: 'code',
  label: 'Access code',
  hint: 'The participant enters this code to open their portal.',
  name: 'accessCode',
  heading: 'Access code requirements',
  headingLevel: 3,
  requirements: [
    {
      id: 'uppercase',
      label: 'Use at least one uppercase letter',
      pattern: '[A-Z]',
    },
    { id: 'number', label: 'Use at least one number', pattern: '[0-9]' },
  ],
} as const

const summary = (uppercase: string, number: string) =>
  `Use at least one uppercase letter status ${uppercase}. Use at least one number status ${number}.`

const field = () => document.querySelector('input') as HTMLInputElement
const status = () => document.querySelector('[role="status"]')?.textContent
const checked = () =>
  [...document.querySelectorAll('li')].map((item) =>
    item.classList.contains('pathable-validation__item--checked'),
  )
const type = (value: string) => {
  fireEvent.change(field(), { target: { value } })
}
const pause = (time: number) => {
  act(() => {
    vi.advanceTimersByTime(time)
  })
}

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  document.body.innerHTML = ''
})

describe('Validation rendering', () => {
  it('renders the default fixture on the server', () => {
    const html = renderToString(<Validation {...props} />)
    expect(comparable(html)).toBe(fixture('default'))
  })

  it('renders the plain list and the field with its value on the server, whatever the value', () => {
    for (const state of [{ defaultValue: 'River7' }, { value: 'River7' }]) {
      const html = renderToString(<Validation {...props} {...state} />)
      expect(comparable(html)).toBe(
        comparable(
          (fixtures.get('default')?.source ?? '').replace(
            '<input',
            '<input value="River7"',
          ),
        ),
      )
    }
  })

  it('reaches the checking state when it hydrates', async () => {
    const container = document.createElement('div')
    container.innerHTML = renderToString(<Validation {...props} />)
    document.body.append(container)
    const root = await act(() =>
      hydrateRoot(container, <Validation {...props} />),
    )
    expect(comparable(container.innerHTML)).toBe(fixture('checking'))
    act(() => {
      root.unmount()
    })
  })

  it('reaches the partly-met state after typing', () => {
    const { container } = render(<Validation {...props} />)
    type('River')
    pause(500)
    expect(comparable(container.innerHTML)).toBe(fixture('partly-met'))
  })

  it('shows defaultValue after hydration with an empty status region', () => {
    render(<Validation {...props} defaultValue="River" />)
    pause(2000)
    expect(field().value).toBe('River')
    expect(checked()).toEqual([true, false])
    expect(status()).toBe('')
  })

  it('keeps text typed before it hydrates', async () => {
    const container = document.createElement('div')
    container.innerHTML = renderToString(<Validation {...props} />)
    document.body.append(container)
    field().value = 'R7'
    const root = await act(() =>
      hydrateRoot(container, <Validation {...props} />),
    )
    expect(field().value).toBe('R7')
    expect(checked()).toEqual([true, true])
    act(() => {
      root.unmount()
    })
  })

  it('writes the status region after typing pauses', () => {
    render(<Validation {...props} />)
    type('R')
    pause(499)
    type('R7')
    pause(499)
    expect(status()).toBe('')
    pause(1)
    expect(status()).toBe(summary('complete', 'complete'))
    type('')
    pause(500)
    expect(status()).toBe(summary('incomplete', 'incomplete'))
  })

  it('adds className after the component class and gives the ref the wrapper', () => {
    const ref = { current: null as HTMLDivElement | null }
    const { container } = render(
      <Validation {...props} className="margin-top-2" ref={ref} />,
    )
    expect(ref.current).toBe(container.firstElementChild)
    expect(ref.current?.className).toBe('pathable-validation margin-top-2')
  })

  it('strips generated attributes passed at runtime', () => {
    const passed = {
      ...props,
      'aria-describedby': 'x',
      'aria-controls': 'x',
      'aria-labelledby': 'x',
    } as unknown as ValidationProps
    const { container } = render(<Validation {...passed} />)
    const root = container.firstElementChild as HTMLElement
    for (const name of [
      'aria-describedby',
      'aria-controls',
      'aria-labelledby',
    ]) {
      expect(root.hasAttribute(name)).toBe(false)
    }
    expect(field().getAttribute('aria-describedby')).toBe('code-hint')
    expect(field().getAttribute('aria-controls')).toBe('code-checklist')
  })
})

describe('Validation controlled', () => {
  it('follows value and does not change by itself', () => {
    const onValueChange = vi.fn()
    const { rerender } = render(
      <Validation {...props} value="R" onValueChange={onValueChange} />,
    )
    type('R7')
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('R7')
    expect(field().value).toBe('R')
    expect(checked()).toEqual([true, false])
    rerender(<Validation {...props} value="7" onValueChange={onValueChange} />)
    expect(field().value).toBe('7')
    expect(checked()).toEqual([false, true])
    pause(500)
    expect(status()).toBe(summary('incomplete', 'complete'))
  })
})
