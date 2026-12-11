---
'@pathableai/styles': patch
---

Text and links on a light surface inside `pathable-dark-background` now keep
the colours they have outside it, whatever the component. The dark container
no longer applies USWDS's rules that coloured every paragraph, span and link in
it white or pale. It sets white text on itself, and plain text inherits white.
A `pathable-link` or a bare `<a>` on it is pale at rest, visited, hovered and
pressed, and a hint, error message, checkbox or radio description, calendar
day, process list heading or form link is white or pale there. Every light
surface resets these, so the nearest container decides: the `bg-white`,
`bg-base-lightest`, `bg-base-lighter` and other light `bg-*` utilities, the
card, summary box, white checkbox and radio tile labels, table, breadcrumb,
pagination, alert and footer sections.
This fixes the "Next" link in the pagination, which was 1.1:1 on white.

Text that sets its own dark colour and has no surface, such as a checkbox
label, an outline button, side navigation or `text-ink`, stays dark if placed
straight on the dark surface: put it on a light surface. The package's
dark background guidance in `components/SKILL.md` states the full rule, and
each component page states in one sentence how that component behaves inside
the container.
