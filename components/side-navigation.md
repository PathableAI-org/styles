---
name: Side navigation
slug: side-navigation
kind: static
summary: A vertical list of links to the pages in a section, with the current page marked and sub-pages nested below their parent.
styles-class: pathable-sidenav
variants: []
react:
  export: SideNavigation
  props:
    - name: aria-label
      description: The name of the navigation landmark, in the page's language. Required.
    - name: items
      description: The top-level links as `{ href, label, current?, items? }` objects. At least one. `items` nests the next level, up to three levels.
    - name: ref
      description: A ref to the nav element.
accessibility:
  states:
    - id: single-current
      fixture: default
      selector: 'a[aria-current="page"]'
    - id: three-current
      fixture: three-levels
      selector: 'a[aria-current="page"]'
    - id: two-current
      fixture: two-levels
      selector: 'a[aria-current="page"]'
  regions:
    - id: single-current-mark
      fixture: default
      selector: 'a[aria-current="page"]'
      pseudo: after
    - id: single-current-link
      fixture: default
      selector: 'a[aria-current="page"]'
    - id: single-other-link
      fixture: default
      selector: 'a[href="/account/profile"]'
    - id: three-current-mark
      fixture: three-levels
      selector: 'a[aria-current="page"]'
      pseudo: after
    - id: three-current-link
      fixture: three-levels
      selector: 'a[aria-current="page"]'
    - id: three-other-link
      fixture: three-levels
      selector: 'a[href="/help"]'
    - id: two-current-mark
      fixture: two-levels
      selector: 'a[aria-current="page"]'
      pseudo: after
    - id: two-current-link
      fixture: two-levels
      selector: 'a[aria-current="page"]'
    - id: two-other-link
      fixture: two-levels
      selector: 'a[href="/pathways"]'
  families:
    text-contrast:
      cases: [default, three-levels, two-levels]
    non-text-contrast:
      cases: [default, three-levels, two-levels]
      regions: [single-current-mark, three-current-mark, two-current-mark]
    colour-alone:
      cases:
        [
          default,
          three-levels,
          two-levels,
          single-current,
          three-current,
          two-current,
        ]
      cues:
        default: The current link has a bar at its left edge.
        three-levels: The current link has a bar at its left edge.
        two-levels: The current link has a bar at its left edge.
        single-current: The current link has a bar at its left edge.
        three-current: The current link has a bar at its left edge.
        two-current: The current link has a bar at its left edge.
      distinct:
        - [single-current-link, single-other-link]
        - [three-current-link, three-other-link]
        - [two-current-link, two-other-link]
    focus-visible:
      cases: [default, three-levels, two-levels]
    keyboard:
      cases: [default, three-levels, two-levels]
    name-role-state:
      cases: [default, three-levels, two-levels]
    target-size:
      cases: [default, three-levels, two-levels]
    reflow:
      cases: [default, three-levels, two-levels]
    text-resize:
      cases: [default, three-levels, two-levels]
    text-spacing:
      cases: [default, three-levels, two-levels]
    forced-colours:
      cases:
        [
          default,
          three-levels,
          two-levels,
          single-current,
          three-current,
          two-current,
        ]
      regions:
        [
          single-current-mark,
          single-current-link,
          single-other-link,
          three-current-mark,
          three-current-link,
          three-other-link,
          two-current-mark,
          two-current-link,
          two-other-link,
        ]
      distinct:
        - [single-current-link, single-other-link]
        - [three-current-link, three-other-link]
        - [two-current-link, two-other-link]
    reduced-motion:
      cases: [default, three-levels, two-levels]
guarantees:
  - id: list
    claim: The list has no bullets, margin or padding, and a 1 px light grey border below the last item.
  - id: item-divider
    claim: Each list item has a 1 px light grey border above it, including items in a nested list.
  - id: link-box
    claim: Each link is a block with 8 px of padding above and below and 16 px on the left and right, no underline and Nunito at the small text size.
  - id: link-colour
    claim: A link that is not the current page is dark grey with a contrast of at least 4.5:1, turns the theme link colour and gains a light background while hovered.
  - id: current
    claim: The current link is bold in the theme link colour, with a 4 px bar in the same colour along its left edge.
  - id: sublist
    claim: A nested list uses the smaller text size and indents its links a further 16 px for each level of nesting.
  - id: focus-ring
    claim: When a link is focused with the keyboard, it has a 2 px solid outline in the theme's focus ring colour with no offset, so the outline stays inside the list.
---

# Side navigation

A vertical list of links to the pages in a section, with the current page
marked and sub-pages nested below their parent. Put the `<nav>` element around
a `<ul class="pathable-sidenav">` of `<li class="pathable-sidenav__item">`
items, each holding one `<a>`. The `<nav>` is a landmark, so give it an
`aria-label`.

## When to use

- Moving between the pages of one section, such as the settings pages of an
  account or the topics in a help centre.
- A hierarchy of up to three levels beside the page content.

Use something else when:

- the links are the main navigation of the whole site: use the header;
- the links move through a sequence of results: use `pathable-pagination`;
- the links show where the person is in a hierarchy as a trail: use
  `pathable-breadcrumb`.

## Example

<!-- package: styles -->

Load the stylesheet once in the application; no JavaScript is needed:

```css
@import '@pathableai/styles';
```

<!-- /package -->

<!-- package: react -->

The component imports its own stylesheet; no JavaScript is needed.

<!-- /package -->

<!-- css-files -->

<!-- example: default -->

## States

Each state is complete markup for one use of the side navigation. Copy the one
closest to what you need.

<!-- examples -->

## Variants

<!-- package: styles -->

The side navigation has no modifier classes: there is one look. Depth is set
by nesting, not by a class.

<!-- /package -->

<!-- package: react -->

The side navigation has no variant props: there is one look. Depth is set by
nesting `items`, not by a prop.

<!-- /package -->

## Composition

<!-- package: styles -->

- `nav[aria-label]`: the landmark. Use a name that differs from the site's
  other navigation landmarks.
- `pathable-sidenav`: the top-level `<ul>`.
- `pathable-sidenav__item`: each `<li>`, at every level.
- `pathable-sidenav__sublist`: a nested `<ul>`, placed inside the `<li>` of
  its parent link, after the link.
- `pathable-current`: on the `<a>` of the current page. Put it also on the
  link of each parent section of the current page, which shows the path to
  it.
- `aria-current="page"`: on the one link for the page the person is on.
- The links are plain `<a>` elements with no element classes.

<!-- /package -->

<!-- package: react -->

- SideNavigation renders the `<nav>`, the top-level `<ul>`, one `<li>` per
  item at every level and a nested `<ul>` inside the `<li>` of an item that
  has `items`, after its link.
- Nesting stops at three levels; the types reject a fourth.
- Set `current` on the item for the page the person is on. Its link gets
  `pathable-current` and `aria-current="page"`, and the link of each parent
  section of it gets `pathable-current`, which shows the path to it.
- The links are plain `<a>` elements with no element classes.
- Other nav attributes and `className` pass through to the `<nav>`.

<!-- /package -->

## Guarantees

The guarantees are the list in the front matter at the top of this page. Each
is expected behaviour.

The colours are fixed when the package is built. The pixel figures on this page
assume a 16 px root font size.

<!-- accessibility -->

## The consumer owns

<!-- package: styles -->

- The `aria-label` of the `<nav>`, and keeping it unique among the page's
  navigation landmarks.
- Which link is current: the `pathable-current` class and `aria-current` must
  move with the page.
- Link targets, and link text that makes sense out of context.
- Keeping the list short and the nesting to three levels at most.
- Placing the navigation beside or above the page content and its behaviour at
  narrow widths.

<!-- /package -->

<!-- package: react -->

- The required `aria-label` of the `<nav>`, and keeping it unique among the
  page's navigation landmarks.
- Which item is current: `current` must move with the page.
- Link targets, and link text that makes sense out of context.
- Keeping the list short and the nesting to three levels at most.
- Placing the navigation beside or above the page content and its behaviour at
  narrow widths.

<!-- /package -->
