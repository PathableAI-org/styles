---
name: Side navigation
slug: side-navigation
kind: component
implementations:
  styles:
    behaviour: static
    visibility: public
  react:
    behaviour: static
    visibility: public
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
  regions:
    - id: default-profile
      fixture: default
      selector: 'a[href="/account/profile"]'
    - id: first-current-profile
      fixture: first-current
      selector: 'a[href="/account/profile"]'
    - id: first-current-bar
      fixture: first-current
      selector: 'a[href="/account/profile"]'
      pseudo: after
      hide: element
    - id: two-levels-all-pathways
      fixture: two-levels
      selector: 'a[href="/pathways"]'
    - id: two-levels-first-current-all-pathways
      fixture: two-levels-first-current
      selector: 'a[href="/pathways"]'
    - id: three-levels-help-home
      fixture: three-levels
      selector: 'a[href="/help"]'
    - id: three-levels-first-current-help-home
      fixture: three-levels-first-current
      selector: 'a[href="/help"]'
    - id: two-levels-nested-bar
      fixture: two-levels
      selector: 'a[href="/pathways/healthcare/patient-care-technician"]'
      pseudo: after
      hide: element
    - id: three-levels-nested-bar
      fixture: three-levels
      selector: 'a[href="/help/applications/documents/accepted-formats"]'
      pseudo: after
      hide: element
    - id: default-bar
      fixture: default
      selector: 'a[href="/account/notifications"]'
      pseudo: after
      hide: element
  families:
    text-contrast:
      cases:
        [
          default,
          first-current,
          two-levels,
          two-levels-first-current,
          three-levels,
          three-levels-first-current,
        ]
    non-text-contrast:
      cases: [default, first-current, two-levels, three-levels]
      regions:
        [
          default-bar,
          first-current-bar,
          two-levels-nested-bar,
          three-levels-nested-bar,
        ]
    colour-alone:
      cases:
        [
          default,
          first-current,
          two-levels,
          two-levels-first-current,
          three-levels,
          three-levels-first-current,
        ]
      cues:
        default: The current link is bold and has a 4 px bar along its left edge.
        first-current: The current link is bold and has a 4 px bar along its left edge.
        two-levels: The current link is bold and has a 4 px bar along its left edge.
        two-levels-first-current: The current link is bold and has a 4 px bar along its left edge.
        three-levels: The current link is bold and has a 4 px bar along its left edge.
        three-levels-first-current: The current link is bold and has a 4 px bar along its left edge.
      distinct:
        - [default-profile, first-current-profile]
        - [two-levels-all-pathways, two-levels-first-current-all-pathways]
        - [three-levels-help-home, three-levels-first-current-help-home]
    focus-visible:
      cases:
        [
          default,
          first-current,
          two-levels,
          two-levels-first-current,
          three-levels,
          three-levels-first-current,
        ]
    keyboard:
      cases:
        [
          default,
          first-current,
          two-levels,
          two-levels-first-current,
          three-levels,
          three-levels-first-current,
        ]
    name-role-state:
      cases:
        [
          default,
          first-current,
          two-levels,
          two-levels-first-current,
          three-levels,
          three-levels-first-current,
        ]
    target-size:
      cases:
        [
          default,
          first-current,
          two-levels,
          two-levels-first-current,
          three-levels,
          three-levels-first-current,
        ]
    reflow:
      cases:
        [
          default,
          first-current,
          two-levels,
          two-levels-first-current,
          three-levels,
          three-levels-first-current,
        ]
    text-resize:
      cases:
        [
          default,
          first-current,
          two-levels,
          two-levels-first-current,
          three-levels,
          three-levels-first-current,
        ]
    text-spacing:
      cases:
        [
          default,
          first-current,
          two-levels,
          two-levels-first-current,
          three-levels,
          three-levels-first-current,
        ]
    forced-colours:
      cases:
        [
          default,
          first-current,
          two-levels,
          two-levels-first-current,
          three-levels,
          three-levels-first-current,
        ]
      regions:
        [
          default-bar,
          first-current-bar,
          two-levels-nested-bar,
          three-levels-nested-bar,
        ]
      distinct:
        - [default-profile, first-current-profile]
        - [two-levels-all-pathways, two-levels-first-current-all-pathways]
        - [three-levels-help-home, three-levels-first-current-help-home]
    reduced-motion:
      cases:
        [
          default,
          first-current,
          two-levels,
          two-levels-first-current,
          three-levels,
          three-levels-first-current,
        ]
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
    claim: When a link is focused with the keyboard, it has a 2 px solid outline in the PathAble ink colour (or the focus ring colour a surface sets) with no offset, so the outline stays inside the list.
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

The CSS comes from the root stylesheet `@pathableai/react/styles.css`; no
JavaScript is needed.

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

Inside `pathable-dark-background`, the side navigation keeps its own dark colour, so put it on a light surface (a `bg-white` block or a card) inside the dark container; there it keeps the colours it has outside the container, and the rest of the component's text and links are white and pale on the dark surface.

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
- The surface behind the navigation. The accessibility claims hold on the white
  page surface the fixtures use; the contrast of the links, the current bar and
  the focus ring against any other surface is the application's to check.
- What the claims do not check: that the `aria-label` and the link text are in
  the page's language, and that the links lead where their text says.

<!-- /package -->

<!-- package: react -->

- The required `aria-label` of the `<nav>`, and keeping it unique among the
  page's navigation landmarks.
- Which item is current: `current` must move with the page.
- Link targets, and link text that makes sense out of context.
- Keeping the list short and the nesting to three levels at most.
- Placing the navigation beside or above the page content and its behaviour at
  narrow widths.
- The surface behind the navigation. The accessibility claims hold on the white
  page surface the fixtures use; the contrast of the links, the current bar and
  the focus ring against any other surface is the application's to check.
- What the claims do not check: that the `aria-label` and the link text are in
  the page's language, and that the links lead where their text says.

<!-- /package -->
