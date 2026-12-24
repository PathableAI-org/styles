---
name: Breadcrumb
slug: breadcrumb
kind: component
implementations:
  styles:
    behaviour: static
    visibility: public
  react:
    behaviour: static
    visibility: public
summary: A secondary navigation trail that shows the path from the top of the site to the current page, as a row of links ending in the current page's name.
styles-class: pathable-breadcrumb
variants:
  - axis: overflow
    default: default
    values:
      - value: default
        description: A trail wider than its container wraps onto further lines
        styles: none
        react:
          prop: overflow
          value: default
      - value: truncate
        description: 'Kept for existing markup; the trail wraps like the default trail'
        styles: pathable-breadcrumb--truncate
        react:
          prop: overflow
          value: truncate
react:
  export: Breadcrumb
  props:
    - name: aria-label
      description: The name of the navigation landmark, in the page's language. Required.
    - name: links
      description: The ancestors of the current page as `{ href, label }` objects, top of the site first. At least one.
    - name: current
      description: The current page's name. It is the last item and is not a link.
    - name: ref
      description: A ref to the nav element.
accessibility:
  regions:
    - id: default-separator
      fixture: default
      selector: '.pathable-breadcrumb__list-item:nth-child(1)'
      pseudo: after
      hide: image
      widths: [1280]
    - id: truncate-separator
      fixture: truncate
      selector: '.pathable-breadcrumb__list-item:nth-child(1)'
      pseudo: after
      hide: image
      widths: [1280]
    - id: default-back-arrow
      fixture: default
      selector: '.pathable-breadcrumb__list-item:nth-last-child(2) .pathable-breadcrumb__link'
      pseudo: before
      hide: image
      widths: [375]
    - id: truncate-back-arrow
      fixture: truncate
      selector: '.pathable-breadcrumb__list-item:nth-last-child(2) .pathable-breadcrumb__link'
      pseudo: before
      hide: image
      widths: [375]
  families:
    text-contrast:
      cases: [default, truncate]
    non-text-contrast:
      cases: [default, truncate]
      regions:
        [
          default-separator,
          truncate-separator,
          default-back-arrow,
          truncate-back-arrow,
        ]
    colour-alone:
      not-applicable: The trail shows no state that changes. The current page is told apart by being the last item, plain text instead of a link, and is named by aria-current.
    focus-visible:
      cases: [default, truncate]
    keyboard:
      cases: [default, truncate]
    name-role-state:
      cases: [default, truncate]
    target-size:
      cases: [default, truncate]
    reflow:
      cases: [default, truncate]
    text-resize:
      cases: [default, truncate]
    text-spacing:
      cases: [default, truncate]
    forced-colours:
      cases: [default, truncate]
      regions:
        [
          default-separator,
          truncate-separator,
          default-back-arrow,
          truncate-back-arrow,
        ]
    reduced-motion:
      cases: [default, truncate]
guarantees:
  - id: wrapping
    claim: From a viewport width of 480 px the trail wraps onto further lines when it is wider than its container, each item but the last is followed by a chevron separator, and lines are 1.5 times the font size apart.
  - id: narrow-parent-link
    claim: Below a viewport width of 480 px only the parent link, the item before the current page, is shown, with a back arrow before it; the other items are hidden from view and stay in the page for screen readers, and one whose link has focus is shown while it has focus.
  - id: link-style
    claim: Each link is in the theme link colour and underlined under its text only, not under its padding or the separators, and the link changes to the darker hover colour on hover.
  - id: spacing
    claim: From a viewport width of 480 px the trail has 16 px of padding above and below and none at the sides, and its list has 4 px of padding with a matching negative margin so a focus ring on the first link is not clipped.
  - id: truncate
    claim: A trail with the truncate modifier wraps and collapses exactly like the default trail, so no text is cut off.
---

# Breadcrumb

A secondary navigation trail that shows the path from the top of the site to
the current page, as a row of links ending in the current page's name. Put the
class on a `<nav>` that holds an ordered list of items. The current page is the
last item, marked with `aria-current="page"`, and is not a link.

## When to use

- A record or page that sits several levels down, such as a participant's
  employment plan inside their case file, where the reader needs a way back up.
- A site whose sections nest in a fixed hierarchy that the reader can
  predict.

Use something else when:

- the reader moves sideways between pages of the same level: use
  `pathable-sidenav` or `pathable-pagination`;
- the trail would be one item long: leave it out;
- the items are steps of a process: use `pathable-process-list`.

## Example

<!-- package: styles -->

Load the stylesheet once in the application; no JavaScript is needed:

```css
@import '@pathableai/styles';
```

<!-- /package -->

<!-- package: react -->

The CSS comes from the root stylesheet `@pathableai/react/styles.css`; no
JavaScript is needed.

<!-- /package -->

<!-- css-files -->

<!-- example: default -->

## States

Each state is complete markup for one use of the trail. Copy the one closest to
what you need.

<!-- examples -->

## Variants

<!-- package: styles -->

A trail with `pathable-breadcrumb--truncate` wraps like the default trail. The
modifier is kept for existing markup; leave it off new markup.

<!-- /package -->

<!-- package: react -->

With `overflow="truncate"` the trail wraps like the default trail. The value is
kept for existing code; leave it off new code.

<!-- /package -->

<!-- variants -->

## Composition

<!-- package: styles -->

- `pathable-breadcrumb`: the `<nav>`. Give it an `aria-label` such as
  `Breadcrumb`.
- `pathable-breadcrumb__list`: the `<ol>`. The order of the items is
  meaningful, so use an ordered list.
- `pathable-breadcrumb__list-item`: one `<li>` per level, in order from the
  top to the current page.
- `pathable-breadcrumb__link`: the `<a>` in every item except the last. Put
  the link text in a `<span>` inside the link: it keeps the underline from
  running past the text.
- The last item is `<li class="pathable-breadcrumb__list-item pathable-current"
aria-current="page">` and holds the current page's name in a `<span>`, not a
  link.
- The separators and the back arrow are drawn by the stylesheet; do not add
  icons or separator characters to the markup.
- The 480 px breakpoint follows the viewport, not the trail's container, and
  is set as 30em, which is 480 px at the browser's default 16 px font size.
- Below 480 px the stylesheet shows only the parent link as a back link. The
  trail needs at least two items for that to work.
- The trail has no behaviour of its own. It collapses with CSS only and needs
  no JavaScript.

<!-- /package -->

<!-- package: react -->

- Breadcrumb renders the `<nav>`, the `<ol>` and one `<li>` per level, in
  order from the top to the current page.
- Pass at least one link and the current page's name. Below 480 px the
  stylesheet shows only the parent link, the last of `links`, as a back link,
  so the trail needs at least two items.
- Each link renders as an `<a>` with its text in a `<span>`. The current page
  renders as the last item with `aria-current="page"`, in a `<span>`, not a
  link.
- The separators and the back arrow are drawn by the stylesheet; do not add
  icons or separator characters to the labels.
- The 480 px breakpoint follows the viewport, not the trail's container, and
  is set as 30em, which is 480 px at the browser's default 16 px font size.
- The trail has no behaviour of its own. It collapses with CSS only and needs
  no JavaScript.
- Other nav attributes and `className` pass through; `className` is added
  after the component classes.

<!-- /package -->

Inside `pathable-dark-background`, a breadcrumb is a light surface, so its text and links keep the colours they have outside the container, while text and links directly on the dark surface are white and pale.

## Guarantees

The guarantees are the list in the front matter at the top of this page. Each
is expected behaviour. A trail with the truncate modifier is never cut off: it
wraps like the default trail, so no text is lost at 200 % text or under text
spacing.

<!-- accessibility -->

## The consumer owns

<!-- package: styles -->

- The links: where each one goes and the text it shows. Use the page's
  title, not a generic word such as "Back".
- The hierarchy: which levels appear and in what order. Keep it the same
  as the site's real structure.
- The landmark label: an `aria-label` on the `<nav>` that names the trail in
  the page's language. Two navigation landmarks on one page need different
  labels.
- Marking the last item with `pathable-current` and `aria-current="page"`.
- Space above and below the trail beyond its own padding.
- The accessibility claims hold on the white page surface the fixtures use.
  The contrast of the links, the current page's name, the separators and the
  back arrow on any other surface the application puts behind the trail is
  the application's.
- The claims cover the trail's own rules, on its examples. Long labels make
  the trail wrap onto more lines; keeping them short is the application's
  choice.

<!-- /package -->

<!-- package: react -->

- The links: where each one goes and the text it shows. Use the page's
  title, not a generic word such as "Back".
- The hierarchy: which levels appear and in what order. Keep it the same
  as the site's real structure.
- The landmark label: the required `aria-label` that names the trail in the
  page's language. Two navigation landmarks on one page need different
  labels.
- Space above and below the trail beyond its own padding.

<!-- /package -->
