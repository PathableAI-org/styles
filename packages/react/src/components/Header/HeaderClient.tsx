'use client'

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
} from 'react'
// The header's classes are internal to `@pathableai/styles`: they are in no
// CSS module or bundle, so the component imports their stylesheet itself.
import '@pathableai/styles/dist/internal/header.css'
import { Icon } from '../Icon/index.js'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'
import { useControllableState } from '../../internal/controllable-state/controllable-state.js'
import type { HeaderItem, HeaderLink, HeaderLogo } from './Header.js'

type HeaderClientProps = {
  attributes: HTMLAttributes<HTMLElement>
  className: string | undefined
  rootRef: Ref<HTMLElement> | undefined
  variant: 'basic' | 'extended'
  logo: HeaderLogo
  navLabel: string
  items: HeaderItem[]
  secondaryLinks: HeaderLink[] | undefined
  menuText: string
  closeText: string
  sprite: string | undefined
  /** The search form, rendered on the server and passed through. */
  search: ReactNode
  defaultOpenSubmenu: string | null | undefined
  openSubmenu: string | null | undefined
  onOpenSubmenuChange: ((openSubmenu: string | null) => void) | undefined
  defaultMenuOpen: boolean | undefined
  menuOpen: boolean | undefined
  onMenuOpenChange: ((menuOpen: boolean) => void) | undefined
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Whether the menu button is rendered, which it is only at the narrow width.
 * Only there is the navigation a drawer.
 */
function isDrawerWidth(menuButton: HTMLElement | null): boolean {
  return (
    menuButton !== null &&
    menuButton.isConnected &&
    getComputedStyle(menuButton).display !== 'none'
  )
}

/**
 * Makes everything outside `header` inert and returns the function that undoes
 * it. Elements that were inert already are left as they were.
 */
function makeOutsideInert(header: Element): () => void {
  const made: Element[] = []
  let node: Element = header
  while (node !== document.body && node.parentElement !== null) {
    for (const sibling of node.parentElement.children) {
      if (sibling !== node && !sibling.hasAttribute('inert')) {
        sibling.setAttribute('inert', '')
        made.push(sibling)
      }
    }
    node = node.parentElement
  }
  return () => {
    for (const element of made) element.removeAttribute('inert')
  }
}

/** Focuses the button that shows the panel. */
function focusToggle(nav: HTMLElement, panelId: string): void {
  nav.querySelector<HTMLElement>(`[aria-controls="${panelId}"]`)?.focus()
}

/**
 * Internal client part of `Header`, never exported from the package: the
 * markup and the behaviour of the submenus and of the menu drawer. Before
 * hydration it renders the initial state.
 */
export function HeaderClient({
  attributes,
  className,
  rootRef,
  variant,
  logo,
  navLabel,
  items,
  secondaryLinks,
  menuText,
  closeText,
  sprite,
  search,
  defaultOpenSubmenu,
  openSubmenu,
  onOpenSubmenuChange,
  defaultMenuOpen,
  menuOpen,
  onMenuOpenChange,
}: HeaderClientProps) {
  const [openKey, setOpenKey] = useControllableState<string | null>({
    component: 'Header',
    prop: 'openSubmenu',
    value: openSubmenu,
    defaultValue: defaultOpenSubmenu ?? null,
    onChange: onOpenSubmenuChange,
  })
  const [isMenuOpen, setMenuOpen] = useControllableState<boolean>({
    component: 'Header',
    prop: 'menuOpen',
    value: menuOpen,
    defaultValue: defaultMenuOpen ?? false,
    onChange: onMenuOpenChange,
  })

  const id = useId()
  const navId = `${id}-nav`
  const submenuId = (index: number) => `${id}-submenu-${String(index)}`
  const openIndex = items.findIndex(
    (item) => item.key !== undefined && item.key === openKey,
  )
  const openId = openIndex === -1 ? null : submenuId(openIndex)

  const navRef = useRef<HTMLElement>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const wasMenuOpen = useRef(isMenuOpen)
  const closeMenuRef = useRef(setMenuOpen)

  useLayoutEffect(() => {
    closeMenuRef.current = setMenuOpen
  }, [setMenuOpen])

  // While the drawer is open the page outside the header is inert. Widening
  // the page past the drawer's width closes it.
  useLayoutEffect(() => {
    if (!isMenuOpen) return
    const header = navRef.current?.closest('.pathable-header')
    if (!header) return
    let release: (() => void) | null = null
    const update = () => {
      const drawer = isDrawerWidth(menuButtonRef.current)
      if (drawer && release === null) {
        release = makeOutsideInert(header)
      } else if (!drawer && release !== null) {
        release()
        release = null
        closeMenuRef.current(false)
      }
    }
    update()
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('resize', update)
      release?.()
    }
  }, [isMenuOpen])

  // Opening the drawer moves focus to its close button, and closing it returns
  // focus to the menu button. Nothing moves focus when the page loads. The menu
  // button is hidden under the open drawer, so it takes focus only here, once
  // the closed state is in the document.
  useLayoutEffect(() => {
    if (wasMenuOpen.current === isMenuOpen) return
    wasMenuOpen.current = isMenuOpen
    if (!isDrawerWidth(menuButtonRef.current)) return
    if (isMenuOpen) {
      closeButtonRef.current?.focus()
      return
    }
    const focused = document.activeElement
    if (
      focused === null ||
      focused === document.body ||
      navRef.current?.contains(focused)
    ) {
      menuButtonRef.current?.focus()
    }
  }, [isMenuOpen])

  // A press outside closes the open submenu, and the drawer. It listens in the
  // capture phase, so the click that opens either is never taken as outside.
  useEffect(() => {
    if (openId === null && !isMenuOpen) return
    const press = (event: Event) => {
      const nav = navRef.current
      const target = event.target
      if (nav === null || !(target instanceof Node)) return
      if (openId !== null) {
        const panel = document.getElementById(openId)
        const onToggle =
          target instanceof Element &&
          nav.contains(target) &&
          target.closest('[aria-controls]') !== null
        if (!onToggle && !panel?.contains(target)) setOpenKey(null)
      }
      if (
        isMenuOpen &&
        isDrawerWidth(menuButtonRef.current) &&
        !nav.contains(target) &&
        !menuButtonRef.current?.contains(target)
      ) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('click', press, true)
    return () => {
      document.removeEventListener('click', press, true)
    }
  }, [openId, isMenuOpen, setOpenKey, setMenuOpen])

  // The keys and followed links are heard from the header and its navigation
  // as they bubble, from the server-rendered search too. Neither element is
  // itself a control.
  useLayoutEffect(() => {
    const nav = navRef.current
    const header = nav?.closest<HTMLElement>('.pathable-header')
    if (!nav || !header) return

    // Escape from among the primary items (a top-level item, a submenu button
    // or a submenu) closes the open submenu, as USWDS does, and moves focus to
    // its button only from inside that submenu; from anywhere else in the
    // header it closes the drawer, and is otherwise left alone, as in the
    // search field.
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      const target = event.target as Element
      if (openId !== null && target.closest('.pathable-header__primary')) {
        if (document.getElementById(openId)?.contains(target)) {
          focusToggle(nav, openId)
        }
        setOpenKey(null)
      } else if (isMenuOpen && isDrawerWidth(menuButtonRef.current)) {
        setMenuOpen(false)
      } else {
        return
      }
      event.preventDefault()
    }

    // Tab and Shift+Tab wrap inside the open drawer.
    const wrap = (event: KeyboardEvent) => {
      if (event.key !== 'Tab' || !isMenuOpen) return
      if (!isDrawerWidth(menuButtonRef.current)) return
      const focusable = [
        ...nav.querySelectorAll<HTMLElement>(FOCUSABLE),
      ].filter((element) => element.closest('[hidden]') === null)
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      const edge = event.shiftKey ? first : last
      if (document.activeElement !== edge) return
      event.preventDefault()
      ;(event.shiftKey ? last : first)?.focus()
    }

    // Following a link closes the submenu that holds it and the drawer, which
    // a client-side router would otherwise leave open.
    const follow = (event: MouseEvent) => {
      const link = (event.target as Element).closest('a[href]')
      if (link === null || event.button !== 0) return
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return
      }
      if (openId !== null && document.getElementById(openId)?.contains(link)) {
        focusToggle(nav, openId)
        setOpenKey(null)
      }
      if (isMenuOpen && isDrawerWidth(menuButtonRef.current)) setMenuOpen(false)
    }

    header.addEventListener('keydown', escape)
    nav.addEventListener('keydown', wrap)
    nav.addEventListener('click', follow)
    return () => {
      header.removeEventListener('keydown', escape)
      nav.removeEventListener('keydown', wrap)
      nav.removeEventListener('click', follow)
    }
  }, [openId, isMenuOpen, setOpenKey, setMenuOpen])

  const linkItems = (links: HeaderLink[]) =>
    links.map((link, index) => (
      <li key={index} className="pathable-header__submenu-item">
        <a href={link.href}>{link.label}</a>
      </li>
    ))

  const navbar = (
    <div className="pathable-header__navbar">
      <div className="pathable-header__logo">
        <em className="pathable-header__logo-text">
          <a href={logo.href}>{logo.name}</a>
        </em>
      </div>
      <button
        ref={menuButtonRef}
        type="button"
        className="pathable-header__menu-button"
        aria-expanded={isMenuOpen}
        aria-controls={navId}
        onClick={(event) => {
          // Some browsers do not focus a pressed button.
          event.currentTarget.focus()
          setMenuOpen(!isMenuOpen)
        }}
      >
        {menuText}
      </button>
    </div>
  )

  const closeButton = (
    <button
      ref={closeButtonRef}
      type="button"
      className="pathable-header__close"
      aria-label={closeText}
      onClick={() => {
        setMenuOpen(false)
      }}
    >
      <Icon name="close" {...(sprite === undefined ? {} : { sprite })} />
    </button>
  )

  const primary = (
    <ul className="pathable-header__primary">
      {items.map((item, index) => {
        if (item.key === undefined) {
          return (
            <li
              key={`link-${String(index)}`}
              className="pathable-header__primary-item"
            >
              <a className="pathable-header__link" href={item.href}>
                <span>{item.label}</span>
              </a>
            </li>
          )
        }
        const panelId = submenuId(index)
        const open = index === openIndex
        return (
          <li
            key={`submenu-${item.key}`}
            className="pathable-header__primary-item"
          >
            <button
              type="button"
              className="pathable-header__toggle"
              aria-expanded={open}
              aria-controls={panelId}
              onClick={(event) => {
                event.currentTarget.focus()
                setOpenKey(open ? null : item.key)
              }}
            >
              <span>{item.label}</span>
            </button>
            {item.columns === undefined ? (
              <ul
                className="pathable-header__submenu"
                id={panelId}
                hidden={!open}
              >
                {linkItems(item.links)}
              </ul>
            ) : (
              <div
                className="pathable-header__submenu pathable-header__megamenu"
                id={panelId}
                hidden={!open}
              >
                <div className="pathable-header__megamenu-row">
                  {item.columns.map((column, columnIndex) => (
                    <div
                      key={columnIndex}
                      className="pathable-header__megamenu-column"
                    >
                      <ul className="pathable-header__submenu-list">
                        {linkItems(column)}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )

  const hasSecondaryLinks =
    secondaryLinks !== undefined && secondaryLinks.length > 0

  const nav = (
    <nav
      ref={navRef}
      className="pathable-header__nav"
      id={navId}
      aria-label={navLabel}
      onBlur={(event) => {
        // Focus moving out of the primary navigation closes the submenu.
        const next = event.relatedTarget
        if (openId !== null && next && !event.currentTarget.contains(next)) {
          setOpenKey(null)
        }
      }}
    >
      {variant === 'extended' ? (
        <div className="pathable-header__nav-inner">
          {closeButton}
          {primary}
          {hasSecondaryLinks || search !== null ? (
            <div className="pathable-header__secondary">
              {hasSecondaryLinks ? (
                <ul className="pathable-header__secondary-links">
                  {secondaryLinks.map((link, index) => (
                    <li key={index} className="pathable-header__secondary-item">
                      <a href={link.href}>{link.label}</a>
                    </li>
                  ))}
                </ul>
              ) : null}
              {search}
            </div>
          ) : null}
        </div>
      ) : (
        <>
          {closeButton}
          {primary}
          {search}
        </>
      )}
    </nav>
  )

  return (
    <header
      {...attributes}
      ref={rootRef}
      className={mergeClasses(
        'pathable-header',
        variant === 'extended'
          ? 'pathable-header--extended'
          : 'pathable-header--basic',
        items.some((item) => item.columns !== undefined)
          ? 'pathable-header--megamenu'
          : undefined,
        className,
      )}
    >
      <div className="pathable-header__overlay" />
      {variant === 'extended' ? (
        <>
          {navbar}
          {nav}
        </>
      ) : (
        <div className="pathable-header__nav-container">
          {navbar}
          {nav}
        </div>
      )}
    </header>
  )
}
