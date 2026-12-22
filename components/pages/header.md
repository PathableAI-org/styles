---
name: Header
slug: header
kind: component
implementations:
  styles:
    behaviour: static
    visibility: internal
summary: The top of a site, with its logo, primary navigation and search.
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
      cases: [basic, extended, megamenu, submenu-open, mobile-menu-open]
    keyboard:
      cases: [basic, extended, megamenu, submenu-open, mobile-menu-open]
    target-size:
      cases: [basic, extended, megamenu, submenu-open, mobile-menu-open]
    reflow:
      cases: [basic, extended, megamenu, submenu-open, mobile-menu-open]
    text-resize:
      cases: [basic, extended, megamenu, submenu-open, mobile-menu-open]
    text-spacing:
      cases: [basic, extended, megamenu, submenu-open, mobile-menu-open]
    text-contrast:
      cases: [basic, extended, megamenu, submenu-open, mobile-menu-open]
    focus-visible:
      cases: [basic, extended, megamenu, submenu-open, mobile-menu-open]
    forced-colours:
      cases: [basic, submenu-open, mobile-menu-open]
      regions: [toggle-icon, open-toggle-icon, close-icon, drawer-edge]
    non-text-contrast:
      cases: [basic, submenu-open, mobile-menu-open]
      regions: [toggle-icon, open-toggle-icon, close-icon]
    colour-alone:
      not-applicable: An open submenu or menu is shown by its panel appearing, and no state is told apart by colour alone.
    reduced-motion:
      cases: [basic, extended, megamenu, submenu-open, mobile-menu-open]
---

# Header

The top of a site, with its logo, primary navigation and search. These styles
are internal: no consumer applies their classes. How submenus and the mobile
menu open and close, where focus goes and what the Escape key does are
specified with the React implementation later; the styles provide none of that
behaviour.

## When to use

- At the top of every page of a site, to name it and to reach its main parts.

## Guarantees

The basic header holds the logo and navigation in one row on a wide screen, and
the extended header puts the navigation and secondary links below the logo. A
submenu or megamenu with `hidden` is not shown. On a narrow screen the
navigation is hidden until the menu button has `aria-expanded="true"`, which
shows it as a drawer over an overlay, with a close button.

<!-- accessibility -->

## The consumer owns

- Opening and closing submenus and the menu, keeping `aria-expanded` and
  `hidden` in step, moving and containing focus, and the Escape key.
- While the drawer is open, keeping the page behind it out of reach.
- The logo, link text and destinations, and the name of the navigation.
