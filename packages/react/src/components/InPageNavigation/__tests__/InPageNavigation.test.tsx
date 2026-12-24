import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { InPageNavigation } from '../InPageNavigation'

afterEach(cleanup)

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
  // jsdom does not implement scrollIntoView.
  const stubScroll = () => {
    Element.prototype.scrollIntoView = vi.fn()
  }

  it('makes it current, reports it and moves to its section', () => {
    stubScroll()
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
