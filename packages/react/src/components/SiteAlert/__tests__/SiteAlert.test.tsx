import { createRef } from 'react'
import { afterEach, describe, it, expect } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { List } from '../../List'
import { SiteAlert } from '../SiteAlert'

describe('SiteAlert', () => {
  afterEach(cleanup)

  it('renders a labelled section around a plain nested alert', () => {
    const { container } = render(
      <SiteAlert aria-label="Site alert">Saved</SiteAlert>,
    )
    expect(container.innerHTML).toBe(
      '<section aria-label="Site alert" class="pathable-site-alert"><div class="pathable-alert"><div class="pathable-alert__body"><p class="pathable-alert__text">Saved</p></div></div></section>',
    )
  })

  it('adds a modifier to the section for each variant value', () => {
    const { container } = render(
      <SiteAlert
        aria-label="Site alert"
        status="emergency"
        size="slim"
        icon="no-icon"
        headingVariant="no-heading"
      >
        Saved
      </SiteAlert>,
    )
    expect(container.firstElementChild?.className).toBe(
      'pathable-site-alert pathable-site-alert--emergency pathable-site-alert--slim pathable-site-alert--no-icon pathable-site-alert--no-heading',
    )
    expect(container.querySelector('.pathable-alert')?.className).toBe(
      'pathable-alert',
    )
  })

  it('adds the info modifier only when asked', () => {
    const { container } = render(
      <SiteAlert aria-label="Site alert" status="info">
        Saved
      </SiteAlert>,
    )
    expect(container.firstElementChild?.className).toBe(
      'pathable-site-alert pathable-site-alert--info',
    )
  })

  it('renders the heading at the given level and adds no no-heading modifier', () => {
    const { container } = render(
      <SiteAlert
        aria-label="Site alert"
        heading="Soon"
        headingLevel={4}
        headingClassName="x"
      >
        Later
      </SiteAlert>,
    )
    const heading = screen.getByRole('heading', { level: 4 })
    expect(heading.className).toBe('pathable-alert__heading x')
    expect(container.firstElementChild?.className).toBe('pathable-site-alert')
  })

  it('renders a list in the body instead of the paragraph', () => {
    const { container } = render(
      <SiteAlert
        aria-label="Site alert"
        heading="Today"
        headingLevel={3}
        list={
          <List>
            <li>One</li>
          </List>
        }
      />,
    )
    const body = container.querySelector('.pathable-alert__body')
    expect(body?.querySelector('p')).toBeNull()
    expect(body?.lastElementChild?.outerHTML).toBe(
      '<ul class="pathable-list"><li>One</li></ul>',
    )
  })

  it('adds no role and passes a given role, className and ref to the section', () => {
    const ref = createRef<HTMLElement>()
    const { container, rerender } = render(
      <SiteAlert aria-label="Site alert" ref={ref} className="mine">
        Saved
      </SiteAlert>,
    )
    expect(container.firstElementChild?.hasAttribute('role')).toBe(false)
    expect(ref.current).toBe(container.firstElementChild)
    expect(container.firstElementChild?.className).toBe(
      'pathable-site-alert mine',
    )
    rerender(
      <SiteAlert aria-label="Site alert" role="alert">
        Saved
      </SiteAlert>,
    )
    expect(container.firstElementChild?.getAttribute('role')).toBe('alert')
  })

  it('puts the per-part classes on their parts', () => {
    const { container } = render(
      <SiteAlert
        aria-label="Site alert"
        alertClassName="a"
        bodyClassName="b"
        textClassName="t"
      >
        Saved
      </SiteAlert>,
    )
    expect(container.querySelector('.pathable-alert')?.className).toBe(
      'pathable-alert a',
    )
    expect(container.querySelector('.pathable-alert__body')?.className).toBe(
      'pathable-alert__body b',
    )
    expect(container.querySelector('p')?.className).toBe(
      'pathable-alert__text t',
    )
  })
})
