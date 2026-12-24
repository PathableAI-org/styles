import React, { createRef, useState } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, describe, it, expect, vi } from 'vitest'
import { act, cleanup, fireEvent, render, within } from '@testing-library/react'
import { Footer } from '../Footer'

const logo = { src: '/logo.png', alt: '', name: 'PathAble' }
const links = [
  { href: '/a', label: 'A' },
  { href: '/b', label: 'B' },
]
const socialLinks = [
  { href: 'https://example.com/li', label: 'LinkedIn', icon: 'linkedin' },
]
const groups = [
  { heading: 'Learn', links },
  { heading: 'Work', links, headingId: 'work-heading' },
]
const signUp = { heading: 'Updates', form: <form data-testid="form" /> }

function footer(container: HTMLElement) {
  return container.querySelector('footer') as HTMLElement
}

describe('Footer', () => {
  it('renders the default size without a modifier class', () => {
    const { container } = render(
      <Footer navLabel="Footer navigation" logo={logo} links={links} />,
    )
    expect(footer(container).className).toBe('pathable-footer')
    expect(container.querySelector('nav')?.getAttribute('aria-label')).toBe(
      'Footer navigation',
    )
    expect(
      container.querySelectorAll('.pathable-footer__primary-link'),
    ).toHaveLength(2)
    expect(container.querySelector('address')).toBeNull()
    expect(container.querySelector('.pathable-footer__social-links')).toBeNull()
    expect(
      container.querySelector('.pathable-footer__contact-heading'),
    ).toBeNull()
  })

  it('adds the size modifier classes and className last', () => {
    const slim = render(
      <Footer
        size="slim"
        navLabel="n"
        logo={logo}
        links={links}
        className="x"
      />,
    )
    expect(footer(slim.container).className).toBe(
      'pathable-footer pathable-footer--slim x',
    )
    const big = render(
      <Footer
        size="big"
        navLabel="n"
        logo={logo}
        groups={groups}
        signUp={signUp}
      />,
    )
    expect(footer(big.container).className).toBe(
      'pathable-footer pathable-footer--big',
    )
  })

  it('renders the return-to-top link with a default and overrides', () => {
    const { container, rerender } = render(
      <Footer navLabel="n" logo={logo} links={links} />,
    )
    const link = () =>
      container.querySelector('.pathable-footer__return-to-top a')
    expect(link()?.getAttribute('href')).toBe('#')
    expect(link()?.textContent).toBe('Return to top')
    rerender(
      <Footer
        navLabel="n"
        logo={logo}
        links={links}
        returnToTopHref="#top"
        text={{ returnToTop: 'Retour' }}
      />,
    )
    expect(link()?.getAttribute('href')).toBe('#top')
    expect(link()?.textContent).toBe('Retour')
  })

  it('names each social icon with a title and a unique id', () => {
    const { container } = render(
      <>
        <Footer
          navLabel="n"
          logo={logo}
          links={links}
          socialLinks={socialLinks}
        />
        <Footer
          navLabel="n"
          logo={logo}
          links={links}
          socialLinks={socialLinks}
        />
      </>,
    )
    expect(
      within(container).getAllByRole('link', { name: 'LinkedIn' }),
    ).toHaveLength(2)
    const svgs = Array.from(container.querySelectorAll('svg'))
    expect(svgs).toHaveLength(2)
    const ids = svgs.map((svg) => svg.getAttribute('aria-labelledby'))
    expect(new Set(ids).size).toBe(2)
    svgs.forEach((svg) => {
      expect(svg.getAttribute('role')).toBe('img')
      expect(svg.getAttribute('focusable')).toBe('false')
      const title = svg.querySelector('title')
      expect(title?.id).toBe(svg.getAttribute('aria-labelledby'))
      expect(title?.textContent).toBe('LinkedIn')
      expect(svg.querySelector('use')?.getAttribute('href')).toBe(
        '/assets/img/sprite.svg#linkedin',
      )
    })
  })

  it('uses the sprite prop', () => {
    const { container } = render(
      <Footer
        navLabel="n"
        logo={logo}
        links={links}
        socialLinks={socialLinks}
        sprite="/s.svg"
      />,
    )
    expect(container.querySelector('use')?.getAttribute('href')).toBe(
      '/s.svg#linkedin',
    )
  })

  it('renders the contact heading and address when given', () => {
    const { container } = render(
      <Footer
        navLabel="n"
        logo={logo}
        links={links}
        contactHeading="Support"
        contactLinks={[{ href: 'tel:1', label: '1' }]}
      />,
    )
    expect(
      container.querySelector('.pathable-footer__contact-heading')?.textContent,
    ).toBe('Support')
    expect(container.querySelectorAll('address a')).toHaveLength(1)
  })

  it('names each big group list by its heading', () => {
    const { container } = render(
      <Footer
        size="big"
        navLabel="n"
        logo={logo}
        groups={groups}
        signUp={signUp}
      />,
    )
    const lists = Array.from(container.querySelectorAll('ul'))
    expect(lists).toHaveLength(2)
    lists.forEach((list) => {
      expect(list.getAttribute('role')).toBe('list')
      expect(list.className).toBe('pathable-list pathable-list--unstyled')
      const heading = container.ownerDocument.getElementById(
        list.getAttribute('aria-labelledby') ?? '',
      )
      expect(heading?.tagName).toBe('H4')
    })
    expect(lists[1]?.getAttribute('aria-labelledby')).toBe('work-heading')
    expect(lists[0]?.getAttribute('aria-labelledby')).not.toBe('')
    expect(container.querySelector('h3')?.textContent).toBe('Updates')
    expect(container.querySelector('[data-testid="form"]')).not.toBeNull()
  })

  it('falls back to a generated id for an empty headingId', () => {
    const { container } = render(
      <Footer
        size="big"
        navLabel="n"
        logo={logo}
        groups={[{ heading: 'Learn', links, headingId: '' }]}
        signUp={signUp}
      />,
    )
    const id = container.querySelector('h4')?.id
    expect(id).toBeTruthy()
    expect(container.querySelector('ul')?.getAttribute('aria-labelledby')).toBe(
      id,
    )
  })

  it('passes native attributes and ref to the footer', () => {
    const ref = createRef<HTMLElement>()
    const { container } = render(
      <Footer ref={ref} id="f" navLabel="n" logo={logo} links={links} />,
    )
    expect(ref.current).toBe(footer(container))
    expect(footer(container).id).toBe('f')
  })
})

/**
 * Stubs `matchMedia` so the collapsing query matches, or does not. `resize`
 * changes the width and fires `change` on the query's listeners.
 */
function stubViewport(initial: boolean) {
  let narrow = initial
  const listeners = new Set<() => void>()
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => {
      const collapsing = query === '(max-width: 29.99em)'
      return {
        get matches() {
          return collapsing && narrow
        },
        media: query,
        addEventListener: (type: string, listener: () => void) => {
          if (collapsing && type === 'change') listeners.add(listener)
        },
        removeEventListener: (type: string, listener: () => void) => {
          if (collapsing && type === 'change') listeners.delete(listener)
        },
      }
    }),
  )
  return {
    listeners,
    resize(next: boolean) {
      narrow = next
      act(() => {
        listeners.forEach((listener) => {
          listener()
        })
      })
    },
  }
}

const big = { size: 'big', navLabel: 'n', logo, signUp } as const

describe('Footer big groups that collapse', () => {
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  const buttons = (container: HTMLElement) =>
    within(container).queryAllByRole('button')
  // `hidden: true` keeps the lists of collapsed groups in the result.
  const lists = (container: HTMLElement) =>
    within(container).queryAllByRole('list', { hidden: true })
  const states = (container: HTMLElement) =>
    buttons(container).map((button) => button.getAttribute('aria-expanded'))
  const hidden = (container: HTMLElement) =>
    lists(container).map((list) => list.hidden)

  it('renders the static big markup on the server, even for a narrow screen', () => {
    stubViewport(true)
    const collapsing = renderToString(<Footer {...big} groups={groups} />)
    const fixed = renderToString(
      <Footer {...big} groups={groups} collapsible={false} />,
    )
    expect(collapsing).toBe(fixed)
    expect(collapsing).not.toContain('<button')
    expect(collapsing).not.toContain('hidden')
  })

  it('adds the buttons only after hydration', () => {
    stubViewport(true)
    const element = <Footer {...big} groups={groups} />
    const container = document.createElement('div')
    container.innerHTML = renderToString(element)
    document.body.append(container)
    expect(buttons(container)).toHaveLength(0)
    const onRecoverableError = vi.fn()
    let root: ReturnType<typeof hydrateRoot> | undefined
    act(() => {
      root = hydrateRoot(container, element, { onRecoverableError })
    })
    expect(states(container)).toEqual(['false', 'false'])
    expect(hidden(container)).toEqual([true, true])
    expect(onRecoverableError).not.toHaveBeenCalled()
    act(() => root?.unmount())
    container.remove()
  })

  it('has a collapsed button per group naming its hidden list on a narrow screen', () => {
    stubViewport(true)
    const { container } = render(<Footer {...big} groups={groups} />)
    expect(buttons(container).map((button) => button.textContent)).toEqual([
      'Learn',
      'Work',
    ])
    expect(states(container)).toEqual(['false', 'false'])
    expect(hidden(container)).toEqual([true, true])
    buttons(container).forEach((button, index) => {
      expect(button.getAttribute('type')).toBe('button')
      expect(lists(container)[index]?.id).toMatch(/^\S+$/)
      expect(button.getAttribute('aria-controls')).toBe(
        lists(container)[index]?.id,
      )
    })
  })

  it('shows and hides one group on each click', () => {
    stubViewport(true)
    const onExpandedChange = vi.fn<(expanded: boolean) => void>()
    const { container } = render(
      <Footer
        {...big}
        groups={[
          { ...groups[0]!, defaultExpanded: false, onExpandedChange },
          groups[1]!,
        ]}
      />,
    )
    fireEvent.click(buttons(container)[0]!)
    expect(states(container)).toEqual(['true', 'false'])
    expect(hidden(container)).toEqual([false, true])
    fireEvent.click(buttons(container)[0]!)
    expect(states(container)).toEqual(['false', 'false'])
    expect(hidden(container)).toEqual([true, true])
    expect(onExpandedChange.mock.calls).toEqual([[true], [false]])
  })

  it('starts a group as defaultExpanded says', () => {
    stubViewport(true)
    const { container } = render(
      <Footer
        {...big}
        groups={[{ ...groups[0]!, defaultExpanded: true }, groups[1]!]}
      />,
    )
    expect(states(container)).toEqual(['true', 'false'])
    expect(hidden(container)).toEqual([false, true])
  })

  it('reports a press and follows expanded in controlled mode', () => {
    stubViewport(true)
    const onExpandedChange = vi.fn<(expanded: boolean) => void>()
    const element = (expanded: boolean) => (
      <Footer
        {...big}
        groups={[{ ...groups[0]!, expanded, onExpandedChange }]}
      />
    )
    const { container, rerender } = render(element(false))
    fireEvent.click(buttons(container)[0]!)
    expect(onExpandedChange.mock.calls).toEqual([[true]])
    expect(states(container)).toEqual(['false'])
    rerender(element(true))
    expect(states(container)).toEqual(['true'])
    expect(hidden(container)).toEqual([false])
  })

  it('expands when the parent stores what it reports', () => {
    stubViewport(true)
    function Parent() {
      const [expanded, setExpanded] = useState(false)
      return (
        <Footer
          {...big}
          groups={[{ ...groups[0]!, expanded, onExpandedChange: setExpanded }]}
        />
      )
    }
    const { container } = render(<Parent />)
    fireEvent.click(buttons(container)[0]!)
    expect(states(container)).toEqual(['true'])
  })

  it('has no button on a wide screen', () => {
    stubViewport(false)
    const { container } = render(<Footer {...big} groups={groups} />)
    expect(buttons(container)).toHaveLength(0)
    expect(hidden(container)).toEqual([false, false])
  })

  it('has no button on a narrow screen with collapsible false', () => {
    stubViewport(true)
    const { container } = render(
      <Footer {...big} groups={groups} collapsible={false} />,
    )
    expect(buttons(container)).toHaveLength(0)
    expect(hidden(container)).toEqual([false, false])
  })

  it('drops generated attributes passed in a group despite the types', () => {
    stubViewport(true)
    const forced = {
      ...groups[0]!,
      defaultExpanded: true,
      'aria-expanded': false,
      'aria-controls': 'elsewhere',
      hidden: true,
    }
    const { container } = render(
      // A plain-JavaScript or spread caller can still pass them.
      <Footer {...big} groups={[forced as (typeof groups)[number]]} />,
    )
    expect(states(container)).toEqual(['true'])
    expect(hidden(container)).toEqual([false])
    expect(buttons(container)[0]?.getAttribute('aria-controls')).toBe(
      lists(container)[0]?.id,
    )
    expect(container.querySelector('[aria-controls="elsewhere"]')).toBeNull()
    expect(container.querySelectorAll('[hidden]')).toHaveLength(0)
  })

  it('adds collapsed buttons when the screen becomes narrow', () => {
    const viewport = stubViewport(false)
    const { container } = render(<Footer {...big} groups={groups} />)
    expect(buttons(container)).toHaveLength(0)
    viewport.resize(true)
    expect(states(container)).toEqual(['false', 'false'])
    expect(hidden(container)).toEqual([true, true])
  })

  it('keeps each group state when the width changes', () => {
    const viewport = stubViewport(true)
    const { container } = render(<Footer {...big} groups={groups} />)
    fireEvent.click(within(container).getByRole('button', { name: 'Learn' }))
    viewport.resize(false)
    expect(buttons(container)).toHaveLength(0)
    expect(hidden(container)).toEqual([false, false])
    viewport.resize(true)
    expect(states(container)).toEqual(['true', 'false'])
    expect(hidden(container)).toEqual([false, true])
  })

  it('removes its change listeners on unmount', () => {
    const viewport = stubViewport(true)
    const { unmount } = render(<Footer {...big} groups={groups} />)
    expect(viewport.listeners.size).toBeGreaterThan(0)
    unmount()
    expect(viewport.listeners.size).toBe(0)
  })
})
