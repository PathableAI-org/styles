import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { Header, type HeaderProps } from '../Header'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

// jsdom applies no stylesheet, so the menu button counts as rendered and the
// navigation behaves as the narrow screen's drawer.
const base = {
  logo: { href: '/', name: 'PathAble Care' },
  navLabel: 'Primary navigation',
  items: [
    {
      key: 'care',
      label: 'Care team',
      links: [{ href: '#roster', label: 'Care team roster' }],
    },
    {
      key: 'plan',
      label: 'Plans',
      links: [{ href: '#intake', label: 'Intake assessment' }],
    },
    { href: '#help', label: 'Help' },
  ],
} satisfies HeaderProps

const button = (name: string) => screen.getByRole('button', { name })
const expanded = (name: string) => button(name).getAttribute('aria-expanded')

describe('Header', () => {
  it('renders the initial state on the server', () => {
    const container = document.createElement('div')
    container.innerHTML = renderToString(
      <Header {...base} defaultOpenSubmenu="care" defaultMenuOpen />,
    )
    const toggles = container.querySelectorAll('[aria-controls]')
    expect(
      [...toggles].map((each) => each.getAttribute('aria-expanded')),
    ).toEqual(['true', 'true', 'false'])
  })

  it('keeps one submenu open and reports each change', () => {
    const onOpenSubmenuChange = vi.fn()
    render(<Header {...base} onOpenSubmenuChange={onOpenSubmenuChange} />)
    fireEvent.click(button('Care team'))
    fireEvent.click(button('Plans'))
    expect(expanded('Care team')).toBe('false')
    expect(expanded('Plans')).toBe('true')
    expect(onOpenSubmenuChange.mock.calls).toEqual([['care'], ['plan']])
  })

  it('shows the controlled values and only reports a change', () => {
    const onOpenSubmenuChange = vi.fn()
    const onMenuOpenChange = vi.fn()
    render(
      <Header
        {...base}
        openSubmenu="care"
        onOpenSubmenuChange={onOpenSubmenuChange}
        menuOpen={false}
        onMenuOpenChange={onMenuOpenChange}
      />,
    )
    fireEvent.click(button('Menu'))
    expect(expanded('Menu')).toBe('false')
    expect(onMenuOpenChange).toHaveBeenCalledWith(true)
    expect(expanded('Care team')).toBe('true')
    expect(onOpenSubmenuChange).toHaveBeenCalledWith(null)
  })

  it('makes the page outside inert while the menu is open', () => {
    const { container } = render(
      <>
        <Header {...base} />
        <main>Today</main>
      </>,
    )
    const main = container.querySelector('main') as HTMLElement
    fireEvent.click(button('Menu'))
    expect(main.hasAttribute('inert')).toBe(true)
    expect(document.activeElement).toBe(button('Close menu'))
    fireEvent.click(button('Close menu'))
    expect(main.hasAttribute('inert')).toBe(false)
    expect(document.activeElement).toBe(button('Menu'))
  })

  it.each([
    [
      'Escape',
      () => fireEvent.keyDown(button('Close menu'), { key: 'Escape' }),
    ],
    ['a press outside', () => fireEvent.click(screen.getByRole('main'))],
  ])(
    'returns focus to the menu button after %s closes the menu',
    (_, close) => {
      render(
        <>
          <Header {...base} />
          <main>Today</main>
        </>,
      )
      fireEvent.click(button('Menu'))
      close()
      expect(expanded('Menu')).toBe('false')
      expect(document.activeElement).toBe(button('Menu'))
    },
  )

  it('moves no focus when it loads with the menu open', () => {
    render(<Header {...base} defaultMenuOpen />)
    expect(document.activeElement).toBe(document.body)
  })

  it('closes the submenu and the menu when a link is followed', () => {
    render(<Header {...base} defaultOpenSubmenu="care" defaultMenuOpen />)
    fireEvent.click(screen.getByRole('link', { name: 'Care team roster' }))
    expect(expanded('Care team')).toBe('false')
    expect(expanded('Menu')).toBe('false')
  })

  it.each([
    ['meta', { metaKey: true }],
    ['ctrl', { ctrlKey: true }],
    ['shift', { shiftKey: true }],
    ['alt', { altKey: true }],
    ['a non-primary button', { button: 1 }],
  ])('keeps both open when a link is clicked with %s', (_, init) => {
    render(<Header {...base} defaultOpenSubmenu="care" defaultMenuOpen />)
    fireEvent.click(
      screen.getByRole('link', { name: 'Care team roster' }),
      init,
    )
    expect(expanded('Care team')).toBe('true')
    expect(expanded('Menu')).toBe('true')
  })

  it('closes the open menu when the page widens past the drawer', () => {
    const onMenuOpenChange = vi.fn()
    render(<Header {...base} onMenuOpenChange={onMenuOpenChange} />)
    fireEvent.click(button('Menu'))
    const menu = button('Menu')
    const computed = window.getComputedStyle.bind(window)
    vi.spyOn(window, 'getComputedStyle').mockImplementation((element) =>
      element === menu
        ? ({ display: 'none' } as CSSStyleDeclaration)
        : computed(element),
    )
    act(() => {
      window.dispatchEvent(new Event('resize'))
    })
    expect(onMenuOpenChange).toHaveBeenLastCalledWith(false)
    expect(menu.getAttribute('aria-expanded')).toBe('false')
  })

  it('leaves an Escape in the search field alone with a submenu open', () => {
    render(
      <Header
        {...base}
        defaultOpenSubmenu="care"
        search={{ label: 'Search participants', name: 'search' }}
      />,
    )
    const notPrevented = fireEvent.keyDown(screen.getByRole('searchbox'), {
      key: 'Escape',
    })
    expect(notPrevented).toBe(true)
    expect(expanded('Care team')).toBe('true')
  })

  it('closes the submenu on Escape from another top-level item at desktop width', () => {
    // At desktop width the menu button is not rendered.
    const desktop = document.head.appendChild(document.createElement('style'))
    desktop.textContent = '.pathable-header__menu-button { display: none }'
    onTestFinished(() => {
      desktop.remove()
    })
    render(
      <Header
        {...base}
        items={[...base.items, { href: '#assessments', label: 'Assessments' }]}
        defaultOpenSubmenu="care"
      />,
    )
    const link = screen.getByRole('link', { name: 'Assessments' })
    link.focus()
    fireEvent.keyDown(link, { key: 'Escape' })
    expect(expanded('Care team')).toBe('false')
    expect(document.activeElement).toBe(button('Care team'))
  })

  it('closes the drawer on Escape outside the primary items, over an open submenu', () => {
    render(<Header {...base} defaultOpenSubmenu="care" defaultMenuOpen />)
    fireEvent.keyDown(button('Close menu'), { key: 'Escape' })
    expect(expanded('Menu')).toBe('false')
    expect(expanded('Care team')).toBe('true')
  })

  it('drops the generated attributes passed despite the types', () => {
    const { container } = render(
      <Header
        {...base}
        {...({
          hidden: true,
          'aria-expanded': true,
          'aria-controls': 'x',
        } as object)}
      />,
    )
    const header = container.querySelector('header') as HTMLElement
    expect(header.hasAttribute('hidden')).toBe(false)
    expect(header.hasAttribute('aria-expanded')).toBe(false)
    expect(header.hasAttribute('aria-controls')).toBe(false)
  })
})
