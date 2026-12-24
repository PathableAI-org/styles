import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { InPageNavigation } from '../InPageNavigation'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

// jsdom has no layout: each section's distance from the top of the viewport.
let tops: Record<string, number> = {}
const stubLayout = (initial: Record<string, number>) => {
  tops = initial
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
    function (this: Element) {
      return new DOMRect(0, tops[this.id] ?? 0, 0, 0)
    },
  )
}
const atPageStart = { one: 0, two: 500, 'two-a': 900 }

const sections = [
  { id: 'one', label: 'One' },
  { id: 'two', label: 'Two' },
  { id: 'two-a', label: 'Two A', subsection: true },
]

const content = (
  <>
    <h2 id="one">One</h2>
    <h2 id="two" tabIndex={-1}>
      Two
    </h2>
    <h3 id="two-a">Two A</h3>
  </>
)

const link = (name: string) => screen.getByRole('link', { name })
const currentNames = () =>
  screen
    .getAllByRole('link')
    .filter((element) => element.hasAttribute('aria-current'))
    .map((element) => element.textContent)

describe('InPageNavigation rendering', () => {
  it('links to each section and makes the first current', () => {
    render(<InPageNavigation sections={sections} />)
    expect(
      screen.getByRole('navigation', { name: 'On this page' }),
    ).toBeDefined()
    expect(link('Two').getAttribute('href')).toBe('#two')
    expect(currentNames()).toEqual(['One'])
    expect(link('One').getAttribute('aria-current')).toBe('location')
  })

  it('marks only section items as primary', () => {
    render(<InPageNavigation sections={sections} />)
    const primary = 'pathable-in-page-navigation__item--primary'
    expect(link('Two').parentElement?.classList.contains(primary)).toBe(true)
    expect(link('Two A').parentElement?.classList.contains(primary)).toBe(false)
  })

  it('uses heading and headingId as given', () => {
    render(
      <InPageNavigation
        sections={sections}
        heading="Contents"
        headingId="my-title"
      />,
    )
    const nav = screen.getByRole('navigation', { name: 'Contents' })
    expect(nav.getAttribute('aria-labelledby')).toBe('my-title')
  })

  it('generates a heading ID when headingId is empty', () => {
    render(<InPageNavigation sections={sections} headingId="" />)
    const heading = screen.getByRole('heading', { name: 'On this page' })
    expect(heading.id).toBeTruthy()
  })

  it('strips generated attributes passed at runtime', () => {
    const props = {
      'aria-current': 'page',
      'aria-labelledby': 'x',
    } as unknown as object
    const { container } = render(
      <InPageNavigation {...props} sections={sections} />,
    )
    const root = container.firstElementChild as HTMLElement
    expect(root.hasAttribute('aria-current')).toBe(false)
    expect(root.hasAttribute('aria-labelledby')).toBe(false)
  })

  it('forwards other attributes and adds className after its own', () => {
    const { container } = render(
      <InPageNavigation
        sections={sections}
        id="top"
        className="margin-bottom-2"
      />,
    )
    const root = container.firstElementChild as HTMLElement
    expect(root.id).toBe('top')
    expect(root.className).toBe('pathable-in-page-navigation margin-bottom-2')
  })

  it('renders the content and the initial current link on the server', () => {
    const host = document.createElement('div')
    host.innerHTML = renderToStaticMarkup(
      <InPageNavigation sections={sections} defaultCurrent="two">
        {content}
      </InPageNavigation>,
    )
    expect(host.querySelector('[aria-current]')?.getAttribute('href')).toBe(
      '#two',
    )
    expect(
      host.querySelector('.pathable-in-page-navigation__content h3')?.id,
    ).toBe('two-a')
  })
})

describe('InPageNavigation following a link', () => {
  beforeEach(() => {
    stubLayout({ ...atPageStart })
  })

  // jsdom does not implement scrollIntoView.
  const stubScroll = () => {
    const scrollIntoView = vi.fn()
    Element.prototype.scrollIntoView = scrollIntoView
    return scrollIntoView
  }

  it('makes it current, reports it and moves to its section', () => {
    const scrollIntoView = stubScroll()
    const onCurrentChange = vi.fn()
    render(
      <InPageNavigation sections={sections} onCurrentChange={onCurrentChange}>
        {content}
      </InPageNavigation>,
    )
    fireEvent.click(link('Two A'))
    const target = document.getElementById('two-a') as HTMLElement
    expect(currentNames()).toEqual(['Two A'])
    expect(onCurrentChange.mock.calls).toEqual([['two-a']])
    expect(document.activeElement).toBe(target)
    expect(target.getAttribute('tabindex')).toBe('-1')
    expect(window.location.hash).toBe('#two-a')
    expect(scrollIntoView.mock.contexts).toEqual([target])
    expect(scrollIntoView).toHaveBeenCalledWith({
      block: 'start',
      behavior: 'instant',
    })
  })

  it('leaves a modified click to the browser', () => {
    stubScroll()
    const onCurrentChange = vi.fn()
    render(
      <InPageNavigation sections={sections} onCurrentChange={onCurrentChange}>
        {content}
      </InPageNavigation>,
    )
    fireEvent.click(link('Two'), { ctrlKey: true })
    expect(currentNames()).toEqual(['One'])
    expect(onCurrentChange).not.toHaveBeenCalled()
  })

  it('reports a change but shows current when controlled', () => {
    stubScroll()
    const onCurrentChange = vi.fn()
    const element = (current: string) => (
      <InPageNavigation
        sections={sections}
        current={current}
        onCurrentChange={onCurrentChange}
      >
        {content}
      </InPageNavigation>
    )
    const { rerender } = render(element('one'))
    fireEvent.click(link('Two'))
    expect(onCurrentChange.mock.calls).toEqual([['two']])
    expect(currentNames()).toEqual(['One'])
    rerender(element('two'))
    expect(currentNames()).toEqual(['Two'])
  })
})

describe('InPageNavigation scrolling', () => {
  // jsdom does not implement scrollIntoView.
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn()
  })

  const renderPage = (
    props: {
      defaultCurrent?: string
      onCurrentChange?: (current: string) => void
    } = {},
  ) =>
    render(
      <InPageNavigation sections={sections} {...props}>
        {content}
      </InPageNavigation>,
    )

  it('makes current the last section at or above the top', () => {
    stubLayout({ ...atPageStart })
    renderPage()
    tops = { one: -900, two: -400, 'two-a': 1 }
    fireEvent.scroll(window)
    expect(currentNames()).toEqual(['Two A'])
    tops = { one: -500, two: 0, 'two-a': 400 }
    fireEvent.scroll(window)
    expect(currentNames()).toEqual(['Two'])
  })

  it('keeps a followed link current until its section moves', () => {
    stubLayout({ ...atPageStart })
    renderPage()
    // A last section that cannot reach the top stays below it.
    tops = { one: -700, two: -200, 'two-a': 300 }
    fireEvent.click(link('Two A'))
    fireEvent.scroll(window)
    expect(currentNames()).toEqual(['Two A'])
    tops = { one: -700, two: -200, 'two-a': 300.5 }
    fireEvent.scroll(window)
    expect(currentNames()).toEqual(['Two A'])
    tops = { one: -600, two: -100, 'two-a': 400 }
    fireEvent.scroll(window)
    expect(currentNames()).toEqual(['Two'])
  })

  it('recalculates when a container scrolls and the window does not', () => {
    stubLayout({ ...atPageStart })
    const { container } = renderPage()
    tops = { one: -500, two: 0, 'two-a': 400 }
    fireEvent.click(link('Two'))
    const scroller = container.querySelector(
      '.pathable-in-page-navigation__content',
    ) as Element
    tops = { one: -900, two: -400, 'two-a': 0 }
    fireEvent.scroll(scroller)
    expect(window.scrollY).toBe(0)
    expect(currentNames()).toEqual(['Two A'])
  })

  it('marks the section at the top on mount', () => {
    stubLayout({ one: -500, two: 0, 'two-a': 400 })
    const onCurrentChange = vi.fn()
    renderPage({ onCurrentChange })
    expect(currentNames()).toEqual(['Two'])
    expect(onCurrentChange.mock.calls).toEqual([['two']])
  })

  it('reports nothing on mount when the first section is at the top', () => {
    stubLayout({ ...atPageStart })
    const onCurrentChange = vi.fn()
    renderPage({ onCurrentChange })
    expect(currentNames()).toEqual(['One'])
    expect(onCurrentChange).not.toHaveBeenCalled()
  })

  it('keeps an explicit defaultCurrent on mount', () => {
    stubLayout({ one: -500, two: 0, 'two-a': 400 })
    const onCurrentChange = vi.fn()
    renderPage({ defaultCurrent: 'one', onCurrentChange })
    expect(currentNames()).toEqual(['One'])
    expect(onCurrentChange).not.toHaveBeenCalled()
  })
})
