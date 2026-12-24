import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Banner } from '../Banner'

afterEach(cleanup)

const button = () => screen.getByRole('button', { name: 'Here’s how you know' })
const expanded = () => button().getAttribute('aria-expanded') === 'true'
const panel = () =>
  document.getElementById(
    button().getAttribute('aria-controls') as string,
  ) as HTMLElement

describe('Banner rendering', () => {
  it('uses guidanceId as given', () => {
    render(<Banner guidanceId="my guidance:1" />)
    expect(button().getAttribute('aria-controls')).toBe('my guidance:1')
    expect(panel().id).toBe('my guidance:1')
  })

  it('generates an ID when guidanceId is missing or empty', () => {
    const { container } = render(
      <>
        <Banner />
        <Banner guidanceId="" />
      </>,
    )
    const ids = [...container.querySelectorAll('button')].map((element) =>
      element.getAttribute('aria-controls'),
    )
    expect(new Set(ids).size).toBe(2)
    for (const id of ids) {
      expect(id).toBeTruthy()
      expect(document.getElementById(id as string)).not.toBeNull()
    }
  })

  it('strips generated attributes and children passed at runtime', () => {
    const props = {
      'aria-expanded': true,
      'aria-controls': 'x',
      'aria-label': 'Other',
      'aria-labelledby': 'x',
      hidden: true,
      children: 'Extra',
    } as unknown as React.ComponentProps<typeof Banner>
    const { container } = render(<Banner {...props} />)
    const root = container.firstElementChild as HTMLElement
    for (const name of [
      'aria-expanded',
      'aria-controls',
      'aria-labelledby',
      'hidden',
    ]) {
      expect(root.hasAttribute(name)).toBe(false)
    }
    expect(root.getAttribute('aria-label')).toBe('Official PathAble website')
    expect(root.textContent).not.toContain('Extra')
  })

  it('uses the sprite prop for both guidance icons', () => {
    const { container } = render(<Banner sprite="/s.svg" />)
    const hrefs = Array.from(container.querySelectorAll('use'), (use) =>
      use.getAttribute('href'),
    )
    expect(hrefs).toEqual(['/s.svg#verified', '/s.svg#lock'])
  })

  it('forwards other attributes and adds className after its own', () => {
    const { container } = render(
      <Banner id="top" className="margin-bottom-2" />,
    )
    const root = container.firstElementChild as HTMLElement
    expect(root.id).toBe('top')
    expect(root.className).toBe('pathable-banner margin-bottom-2')
  })
})

describe('Banner server render', () => {
  it.each([
    ['banner-default-guidance', false],
    ['banner-expanded-guidance', true],
  ])('renders the initial state of %s', (id, open) => {
    const host = document.createElement('div')
    host.innerHTML = renderToStaticMarkup(
      <Banner guidanceId={id} defaultExpanded={open} />,
    )
    const control = host.querySelector('button') as HTMLButtonElement
    const content = host.querySelector(
      '.pathable-banner__content',
    ) as HTMLElement
    expect(control.getAttribute('aria-expanded')).toBe(String(open))
    expect(control.getAttribute('aria-controls')).toBe(id)
    expect(content.id).toBe(id)
    expect(content.hasAttribute('hidden')).toBe(!open)
  })
})

describe('Banner state', () => {
  it('toggles when uncontrolled and reports each change', () => {
    const onExpandedChange = vi.fn()
    render(<Banner onExpandedChange={onExpandedChange} />)
    expect(expanded()).toBe(false)
    expect(panel().hidden).toBe(true)
    fireEvent.click(button())
    expect(expanded()).toBe(true)
    expect(panel().hidden).toBe(false)
    fireEvent.click(button())
    expect(expanded()).toBe(false)
    expect(panel().hidden).toBe(true)
    expect(onExpandedChange.mock.calls).toEqual([[true], [false]])
  })

  it('follows expanded and does not change by itself when controlled', () => {
    const onExpandedChange = vi.fn()
    const { rerender } = render(
      <Banner expanded={false} onExpandedChange={onExpandedChange} />,
    )
    fireEvent.click(button())
    expect(onExpandedChange.mock.calls).toEqual([[true]])
    expect(expanded()).toBe(false)
    rerender(<Banner expanded onExpandedChange={onExpandedChange} />)
    expect(expanded()).toBe(true)
    expect(panel().hidden).toBe(false)
  })
})
