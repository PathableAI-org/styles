---
'@pathableai/styles': patch
---

Text and links on a light surface inside `pathable-dark-background` now keep
the colours they have outside it, whatever the component. The dark container
no longer applies USWDS's rules that coloured every paragraph, span and link in
it white or pale. It sets white text on itself, and a `pathable-link` takes its
pale colours at rest, visited, hovered and pressed. The `bg-white` utility, the
card, summary box, table, breadcrumb, pagination, alert and footer sections
reset them, so the nearest container decides. This fixes the "Next" link in
the pagination, which was 1.1:1 on white.

A bare `<a>` without `pathable-link` directly on the dark surface is no longer
recoloured pale, and a component or utility with its own dark text colour and
no surface, such as a hint or `text-ink`, stays dark on it: put them on a light
surface. The package's dark background guidance in `components/SKILL.md` and
each component page link to the full rule.
