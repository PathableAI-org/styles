---
name: Header
slug: header
kind: component
implementations:
  styles:
    behaviour: interactive
    visibility: internal
  react:
    behaviour: interactive
    visibility: public
summary: The top of a site, with its logo, primary navigation and search.
variants:
  - axis: layout
    default: basic
    values:
      - value: basic
        description: The logo and the navigation in one row on a wide screen.
        styles: none
        react:
          prop: variant
          value: basic
      - value: extended
        description: The navigation below the logo, with room for secondary links.
        styles: pathable-header--extended
        react:
          prop: variant
          value: extended
react:
  export: Header
  props:
    - name: logo
      description: The site's name and home link, as `href` and `name`.
    - name: navLabel
      description: The name of the navigation, such as "Primary navigation".
    - name: items
      description: The items of the primary navigation. A link has `href` and `label`. A submenu has `key`, `label` and `links`, and a megamenu has `key`, `label` and `columns`, a list of lists of links. A `key` is unique in the header and names the submenu in the state props; it is not an element `id`.
    - name: secondaryLinks
      description: The links beside the search. Only with `variant="extended"`.
    - name: search
      description: The small search of the navigation, as the `Search` props without `size`, `className` and `sprite`. Left out, there is no search.
    - name: defaultOpenSubmenu
      description: The `key` of the submenu open at first, or `null`, when the header holds its own state. Not with `openSubmenu`.
    - name: openSubmenu
      description: The `key` of the submenu open now, or `null`, when your application holds the state. Not with `defaultOpenSubmenu`.
    - name: onOpenSubmenuChange
      description: Called with the new `key` or `null` each time a submenu opens or closes, in both modes.
    - name: defaultMenuOpen
      description: Whether the menu is open at first, when the header holds its own state. Not with `menuOpen`.
    - name: menuOpen
      description: Whether the menu is open now, when your application holds the state. Not with `defaultMenuOpen`.
    - name: onMenuOpenChange
      description: Called with the new value each time the menu opens or closes, in both modes.
    - name: text
      description: Replaces the English `menu` and `closeMenu` text.
    - name: sprite
      description: The URL the icon sprite is served from.
    - name: className
      description: Utility classes added after the component classes on the header.
    - name: ref
      description: A ref to the header element.
accessibility:
  regions:
    - id: toggle-icon
      fixture: basic
      selector: '.pathable-header__toggle span'
      pseudo: after
      hide: image
      widths: [1280]
    - id: open-toggle-icon
      fixture: submenu-open
      selector: '.pathable-header__toggle span'
      pseudo: after
      hide: image
      widths: [1280]
    - id: close-icon
      fixture: mobile-menu-open
      selector: '.pathable-header__close .pathable-icon'
      widths: [375]
    - id: drawer-edge
      fixture: mobile-menu-open
      selector: '.pathable-header__nav'
      hide: outline
      widths: [375]
  families:
    name-role-state:
      cases:
        [
          basic,
          extended,
          megamenu,
          submenu-open,
          mobile-menu-open,
          two-submenus,
        ]
    keyboard:
      cases:
        [
          basic,
          extended,
          megamenu,
          submenu-open,
          mobile-menu-open,
          two-submenus,
        ]
    target-size:
      cases:
        [
          basic,
          extended,
          megamenu,
          submenu-open,
          mobile-menu-open,
          two-submenus,
        ]
    reflow:
      cases:
        [
          basic,
          extended,
          megamenu,
          submenu-open,
          mobile-menu-open,
          two-submenus,
        ]
    text-resize:
      cases:
        [
          basic,
          extended,
          megamenu,
          submenu-open,
          mobile-menu-open,
          two-submenus,
        ]
    text-spacing:
      cases:
        [
          basic,
          extended,
          megamenu,
          submenu-open,
          mobile-menu-open,
          two-submenus,
        ]
    text-contrast:
      cases:
        [
          basic,
          extended,
          megamenu,
          submenu-open,
          mobile-menu-open,
          two-submenus,
        ]
    focus-visible:
      cases:
        [
          basic,
          extended,
          megamenu,
          submenu-open,
          mobile-menu-open,
          two-submenus,
        ]
    forced-colours:
      cases: [basic, submenu-open, mobile-menu-open]
      regions: [toggle-icon, open-toggle-icon, close-icon, drawer-edge]
    non-text-contrast:
      cases: [basic, submenu-open, mobile-menu-open]
      regions: [toggle-icon, open-toggle-icon, close-icon]
    colour-alone:
      not-applicable: An open submenu or menu is shown by its panel appearing, and no state is told apart by colour alone.
    reduced-motion:
      cases:
        [
          basic,
          extended,
          megamenu,
          submenu-open,
          mobile-menu-open,
          two-submenus,
        ]
---

# Header

The top of a site, with its logo, primary navigation and search. Use it through
the `@pathableai/react` `Header`: the package ships the styles with the
component, so no consumer applies its classes. The header owns which submenu
and whether the menu is open, and the behaviour specification `header.feature`
states how they open and close.

## When to use

- At the top of every page of a site, to name it and to reach its main parts.

## Variants

<!-- variants -->

## States

<!-- examples -->

## Guarantees

The basic header holds the logo and navigation in one row on a wide screen, and
the extended header puts the navigation and secondary links below the logo. A
submenu or megamenu with `hidden` is not shown. On a narrow screen the
navigation is hidden until the menu button has `aria-expanded="true"`, which
shows it as a drawer over an overlay, with a close button. A header with a
megamenu item takes the megamenu layout by itself.

The header also keeps the following, beside the specified behaviour:

- It owns both states, from `defaultOpenSubmenu` and `defaultMenuOpen` when
  uncontrolled, or reports each change and shows `openSubmenu` and `menuOpen`
  when controlled.
- It generates `aria-expanded`, `aria-controls`, `hidden` and the IDs of the
  navigation and the submenus, and drops those attributes passed to it.
- While the menu is open on a narrow screen, the header makes the rest of the
  page `inert`, and restores it when the menu closes. The application does not
  need to. The menu is not a dialog.
- Following a link in the navigation closes its submenu and the menu, so a
  client-side router leaves neither open. A click with a modifier key, which
  opens the link elsewhere, is not treated so by the menu.
- Widening the page until the menu button is no longer shown closes an open
  menu.
- Loading the page with `defaultMenuOpen` moves no focus.
- Client code is only in the internal part of `Header` that renders its markup;
  the search renders on the server.

<!-- behaviour -->

<!-- accessibility -->

## The consumer owns

- The logo, link text and destinations, and the name of the navigation.
- A `key` for each submenu and megamenu, unique in the header.
- What the search does when submitted.
- Marking the current page, and stopping the page behind the open menu from
  scrolling, if wanted.
- Persisting or restoring the state, through the state props.
