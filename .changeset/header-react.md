---
'@pathableai/react': minor
---

Adds `Header`, the top of a site with its logo, primary navigation, submenus,
megamenu and search. One submenu is open at a time, and on a narrow screen the
menu button opens the navigation as a drawer that keeps focus and makes the page
behind it inert. It holds its own state (`defaultOpenSubmenu`,
`defaultMenuOpen`) or takes `openSubmenu` and `menuOpen` with their change
callbacks.
