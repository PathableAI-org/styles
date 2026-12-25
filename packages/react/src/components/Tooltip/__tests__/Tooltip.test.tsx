import { createRequire } from 'node:module'
import { createRef, act } from 'react'
import { hydrateRoot, type Root } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { Tooltip, type TooltipProps } from '../Tooltip'

afterEach(cleanup)

const TEXT = 'Saves your answers without submitting them'
const button = () => screen.getByRole('button', { name: 'Save draft' })
const body = () => screen.getByRole('tooltip', { hidden: true })
const isOpen = () => !body().hasAttribute('hidden')
const example = <Tooltip content={TEXT}>Save draft</Tooltip>

/** The markup with white space between tags and the generated ID made equal. */
function normalise(html: string): string {
  const element = document.createElement('div')
  element.innerHTML = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/>\s+/g, '>')
    .replace(/\s+</g, '<')
    .trim()
  const id = element.querySelector('[role="tooltip"]')?.id ?? ''
  return [...element.querySelectorAll('*')]
    .map((node) =>
      [
        node.tagName,
        ...[...node.attributes]
          .map(({ name, value }) => `${name}=${value.replace(id, 'ID')}`)
          .sort(),
        node.children.length === 0 ? node.textContent : '',
      ].join(' '),
    )
    .join('\n')
}

// The fixtures package is plain JavaScript without declarations.
const { readFixtures } = createRequire(import.meta.url)(
  '@pathableai/fixtures',
) as {
  readFixtures(
    dir: undefined,
    options: { folders: string[] },
  ): { fixtures: Map<string, { html: string }> }[]
}
const fixture =
  readFixtures(undefined, { folders: ['tooltip'] })[0]?.fixtures.get('default')
    ?.html ?? ''

describe('Tooltip before hydration', () => {
  it('renders the default fixture’s markup on the server', () => {
    expect(normalise(renderToString(example))).toBe(normalise(fixture))
  })

  it('opens for a button focused before the page hydrated', async () => {
    const container = document.createElement('div')
    container.innerHTML = renderToString(example)
    document.body.append(container)
    container.querySelector('button')?.focus()
    let root: Root | undefined
    try {
      root = await act(() => hydrateRoot(container, example))
      expect(isOpen()).toBe(true)
    } finally {
      act(() => root?.unmount())
      container.remove()
    }
  })
})

describe('Tooltip rendering', () => {
  it.each(['bottom', 'left', 'right'] as const)(
    'adds the %s placement modifier',
    (position) => {
      render(
        <Tooltip content={TEXT} position={position}>
          Save draft
        </Tooltip>,
      )
      expect(body().className).toBe(
        `pathable-tooltip__body pathable-tooltip__body--${position}`,
      )
    },
  )

  it('passes the class, ref and button attributes to the button', () => {
    const ref = createRef<HTMLButtonElement>()
    const onClick = vi.fn()
    render(
      <Tooltip
        content={TEXT}
        className="margin-top-2"
        ref={ref}
        onClick={onClick}
      >
        Save draft
      </Tooltip>,
    )
    expect(button().className).toBe(
      'pathable-button pathable-tooltip__trigger margin-top-2',
    )
    expect(ref.current).toBe(button())
    fireEvent.click(button())
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('strips generated attributes and state props passed at runtime', () => {
    const props = {
      'aria-describedby': 'x',
      type: 'submit',
      hidden: true,
      open: true,
      defaultOpen: true,
    } as unknown as TooltipProps
    render(
      <Tooltip {...props} content={TEXT}>
        Save draft
      </Tooltip>,
    )
    expect(button().getAttribute('type')).toBe('button')
    expect(button().getAttribute('aria-describedby')).toBe(body().id)
    expect(button().hasAttribute('hidden')).toBe(false)
    expect(button().hasAttribute('open')).toBe(false)
    expect(isOpen()).toBe(false)
  })
})

describe('Tooltip behaviour', () => {
  it('opens while the pointer is over the button', () => {
    render(example)
    expect(isOpen()).toBe(false)
    fireEvent.pointerEnter(button())
    expect(isOpen()).toBe(true)
    fireEvent.pointerLeave(button())
    expect(isOpen()).toBe(false)
  })

  it('stays open as the pointer moves onto the tooltip', () => {
    render(example)
    fireEvent.pointerEnter(button())
    fireEvent.pointerOut(button(), { relatedTarget: body() })
    fireEvent.pointerOver(body(), { relatedTarget: button() })
    expect(isOpen()).toBe(true)
    fireEvent.pointerLeave(body())
    expect(isOpen()).toBe(false)
  })

  it('opens while the button has focus, wherever the pointer is', () => {
    render(example)
    fireEvent.focus(button())
    fireEvent.pointerEnter(button())
    fireEvent.pointerLeave(button())
    expect(isOpen()).toBe(true)
    fireEvent.blur(button())
    expect(isOpen()).toBe(false)
  })

  it('closes on Escape until a new hover or focus starts', () => {
    render(example)
    act(() => button().focus())
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(isOpen()).toBe(false)
    expect(document.activeElement).toBe(button())
    fireEvent.click(button())
    expect(isOpen()).toBe(false)
    fireEvent.pointerEnter(button())
    expect(isOpen()).toBe(true)
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(isOpen()).toBe(false)
    act(() => button().blur())
    act(() => button().focus())
    expect(isOpen()).toBe(true)
  })

  it('still counts the pointer on the button after Escape', () => {
    render(example)
    fireEvent.pointerEnter(button())
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(isOpen()).toBe(false)
    act(() => button().focus())
    expect(isOpen()).toBe(true)
    act(() => button().blur())
    expect(isOpen()).toBe(true)
  })

  it('forgets the pointer on the tooltip after Escape', () => {
    render(example)
    fireEvent.pointerEnter(button())
    fireEvent.pointerOut(button(), { relatedTarget: body() })
    fireEvent.pointerOver(body(), { relatedTarget: button() })
    fireEvent.keyDown(document.body, { key: 'Escape' })
    act(() => button().focus())
    act(() => button().blur())
    expect(isOpen()).toBe(false)
  })

  it('calls the consumer’s focus and pointer handlers', () => {
    const handlers = {
      onFocus: vi.fn(),
      onBlur: vi.fn(),
      onPointerEnter: vi.fn(),
      onPointerLeave: vi.fn(),
    }
    render(
      <Tooltip content={TEXT} {...handlers}>
        Save draft
      </Tooltip>,
    )
    fireEvent.focus(button())
    fireEvent.blur(button())
    fireEvent.pointerEnter(button())
    fireEvent.pointerLeave(button())
    for (const handler of Object.values(handlers)) {
      expect(handler).toHaveBeenCalledOnce()
    }
  })
})
