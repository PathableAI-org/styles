import React, { createRef } from 'react'
import { describe, it, expect } from 'vitest'
import { render, within } from '@testing-library/react'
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
