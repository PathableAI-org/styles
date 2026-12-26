import type { HTMLAttributes, ReactNode, Ref } from 'react'
import { Search } from '../Search/index.js'
import type { SearchProps } from '../Search/Search.js'
import type { ControllableStateProps } from '../../internal/controllable-state/controllable-state.js'
import {
  stripGenerated,
  type RefuseGenerated,
} from '../../internal/generated-attributes/generated-attributes.js'
import { HeaderClient } from './HeaderClient.js'

/** The attributes the header generates on its buttons, panels and lists. */
type GeneratedPartAttributes = RefuseGenerated<
  'id' | 'aria-expanded' | 'aria-controls' | 'hidden'
>

/** A link of the header. */
export type HeaderLink = GeneratedPartAttributes & {
  /** The link target. */
  href: string
  /** The link text. */
  label: ReactNode
}

/** A top-level link of the primary navigation. */
export type HeaderLinkItem = HeaderLink & {
  key?: never
  links?: never
  columns?: never
}

/** A top-level button of the primary navigation that shows a submenu. */
export type HeaderSubmenuItem = GeneratedPartAttributes & {
  /**
   * Identifies the submenu, unique in the header: the value of
   * `openSubmenu`, `defaultOpenSubmenu` and `onOpenSubmenuChange`. It is not
   * an element `id`.
   */
  key: string
  /** The button text. */
  label: ReactNode
  /** The links of the submenu. */
  links: HeaderLink[]
  href?: never
  columns?: never
}

/** A top-level button of the primary navigation that shows a megamenu. */
export type HeaderMegamenuItem = GeneratedPartAttributes & {
  /**
   * Identifies the megamenu, unique in the header: the value of
   * `openSubmenu`, `defaultOpenSubmenu` and `onOpenSubmenuChange`. It is not
   * an element `id`.
   */
  key: string
  /** The button text. */
  label: ReactNode
  /** The columns of the megamenu, each a list of links. */
  columns: HeaderLink[][]
  href?: never
  links?: never
}

/** A top-level item of the primary navigation. */
export type HeaderItem = HeaderLinkItem | HeaderSubmenuItem | HeaderMegamenuItem

/** The logo: the site's name, linking to its home page. */
export type HeaderLogo = {
  /** The link target. */
  href: string
  /** The site's name. */
  name: ReactNode
}

/** The header's search: the `Search` props, without those the header sets. */
export type HeaderSearch = Omit<SearchProps, 'size' | 'className' | 'sprite'>

/** The language-dependent text, with English defaults. */
export type HeaderText = {
  /** The text of the button that opens the menu. Default "Menu". */
  menu: string
  /** The name of the button that closes the menu. Default "Close menu". */
  closeMenu: string
}

/** The state of the open submenu: uncontrolled or controlled. */
type SubmenuStateProps = ControllableStateProps<
  {
    /** The `key` of the submenu open at first, or `null`. */
    defaultOpenSubmenu?: string | null
    /** The `key` of the submenu open now, or `null`. */
    openSubmenu?: string | null
    /** Called with the new value each time a submenu opens or closes. */
    onOpenSubmenuChange?: (openSubmenu: string | null) => void
  },
  'defaultOpenSubmenu',
  'openSubmenu',
  'onOpenSubmenuChange'
>

/** The state of the menu drawer: uncontrolled or controlled. */
type MenuStateProps = ControllableStateProps<
  {
    /** Whether the menu is open at first. */
    defaultMenuOpen?: boolean
    /** Whether the menu is open now. */
    menuOpen?: boolean
    /** Called with the new value each time the menu opens or closes. */
    onMenuOpenChange?: (menuOpen: boolean) => void
  },
  'defaultMenuOpen',
  'menuOpen',
  'onMenuOpenChange'
>

type VariantProps =
  | {
      /** The layout: one row, or the navigation below the logo. */
      variant?: 'basic'
      secondaryLinks?: never
    }
  | {
      variant: 'extended'
      /** The links beside the search, below the logo. */
      secondaryLinks?: HeaderLink[]
    }

type HeaderBaseProps = Omit<
  HTMLAttributes<HTMLElement>,
  'children' | 'aria-expanded' | 'aria-controls' | 'hidden'
> &
  RefuseGenerated<'aria-expanded' | 'aria-controls' | 'hidden'> & {
    /** The site's name and home link. */
    logo: HeaderLogo
    /** The name of the header's `<nav>`, such as "Primary navigation". */
    navLabel: string
    /** The items of the primary navigation. */
    items: HeaderItem[]
    /** The small search of the navigation. Left out, there is none. */
    search?: HeaderSearch
    /** Overrides of the default English text. */
    text?: Partial<HeaderText>
    /** The URL the icon sprite is served from. */
    sprite?: string
    /** Added after the component classes. */
    className?: string
    ref?: Ref<HTMLElement>
  }

export type HeaderProps = HeaderBaseProps &
  VariantProps &
  SubmenuStateProps &
  MenuStateProps

/** Attributes the header generates, dropped when a caller passes them anyway. */
const GENERATED = ['aria-expanded', 'aria-controls', 'hidden'] as const

/**
 * The top of a site: its logo, primary navigation and search. Submenus and
 * megamenus open one at a time from buttons, and on a narrow screen the menu
 * button opens the navigation as a drawer that takes and keeps focus. It owns
 * both states (uncontrolled) or reports each change (controlled).
 */
export function Header(props: HeaderProps) {
  const {
    logo,
    navLabel,
    items,
    search,
    text,
    sprite,
    variant = 'basic',
    secondaryLinks,
    defaultOpenSubmenu,
    openSubmenu,
    onOpenSubmenuChange,
    defaultMenuOpen,
    menuOpen,
    onMenuOpenChange,
    className,
    ref,
    ...rest
  } = props

  return (
    <HeaderClient
      attributes={stripGenerated(rest, GENERATED)}
      className={className}
      rootRef={ref}
      variant={variant}
      logo={logo}
      navLabel={navLabel}
      items={items}
      secondaryLinks={secondaryLinks}
      menuText={text?.menu ?? 'Menu'}
      closeText={text?.closeMenu ?? 'Close menu'}
      sprite={sprite}
      search={
        search === undefined ? null : (
          <Search
            {...search}
            size="small"
            className="pathable-header__search"
            {...(sprite === undefined ? {} : { sprite })}
          />
        )
      }
      defaultOpenSubmenu={defaultOpenSubmenu}
      openSubmenu={openSubmenu}
      onOpenSubmenuChange={onOpenSubmenuChange}
      defaultMenuOpen={defaultMenuOpen}
      menuOpen={menuOpen}
      onMenuOpenChange={onMenuOpenChange}
    />
  )
}
