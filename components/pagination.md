---
name: Pagination
slug: pagination
kind: static
summary: A row of page links for moving through a long result set, with the current page marked and previous and next links on wider screens.
styles-class: pathable-pagination
variants: []
react:
  export: Pagination
  props:
    - name: aria-label
      description: 'The name of the landmark, in the page''s language, such as "Participant list pages". Required; two pagination landmarks on one page need different labels.'
    - name: currentPage
      description: 'The one-based number of the current page. Throws a RangeError when it is not a whole number from 1, or is greater than `totalPages`.'
    - name: totalPages
      description: 'The number of pages. Leave it out when the last page is not known: the unbounded state. Throws a RangeError when it is not a whole number from 1.'
    - name: pageHref
      description: 'A function that returns the destination of a page number.'
    - name: text
      description: 'Optional overrides of the English text: `previous`, `next`, `arrowSuffix` (hidden, after both), `lastPageSuffix` and `overflow`.'
    - name: sprite
      description: "The URL the arrow icons' sprite is served from, passed to `Icon`."
    - name: ref
      description: 'A ref to the nav element.'
accessibility:
  states:
    - id: mid-current-page
      fixture: default
      selector: '.pathable-pagination__button.pathable-current'
    - id: first-current-page
      fixture: first-page
      selector: '.pathable-pagination__button.pathable-current'
    - id: last-current-page
      fixture: last-page
      selector: '.pathable-pagination__button.pathable-current'
    - id: open-current-page
      fixture: unbounded
      selector: '.pathable-pagination__button.pathable-current'
  regions:
    - id: mid-current-box
      fixture: default
      selector: '.pathable-pagination__button.pathable-current'
      inset: -4
    - id: mid-page-box
      fixture: default
      selector: '.pathable-pagination__button[href="/participants?page=9"]'
      inset: -4
    - id: first-current-box
      fixture: first-page
      selector: '.pathable-pagination__button.pathable-current'
      inset: -4
    - id: first-page-box
      fixture: first-page
      selector: '.pathable-pagination__button[href="/participants?page=2"]'
      inset: -4
    - id: last-current-box
      fixture: last-page
      selector: '.pathable-pagination__button.pathable-current'
      inset: -4
    - id: last-page-box
      fixture: last-page
      selector: '.pathable-pagination__button[href="/participants?page=7"]'
      inset: -4
    - id: open-current-box
      fixture: unbounded
      selector: '.pathable-pagination__button.pathable-current'
      inset: -4
    - id: open-page-box
      fixture: unbounded
      selector: '.pathable-pagination__button[href="/participants?page=11"]'
      inset: -4
    - id: mid-prev-icon
      fixture: default
      selector: '.pathable-pagination__previous-page .pathable-icon'
    - id: mid-next-icon
      fixture: default
      selector: '.pathable-pagination__next-page .pathable-icon'
    - id: first-next-icon
      fixture: first-page
      selector: '.pathable-pagination__next-page .pathable-icon'
    - id: last-prev-icon
      fixture: last-page
      selector: '.pathable-pagination__previous-page .pathable-icon'
    - id: open-prev-icon
      fixture: unbounded
      selector: '.pathable-pagination__previous-page .pathable-icon'
    - id: open-next-icon
      fixture: unbounded
      selector: '.pathable-pagination__next-page .pathable-icon'
  families:
    text-contrast:
      cases: [default, first-page, last-page, unbounded]
    non-text-contrast:
      cases: [default, first-page, last-page, unbounded]
      regions:
        [mid-current-box, first-current-box, last-current-box, open-current-box]
    colour-alone:
      cases:
        [
          default,
          first-page,
          last-page,
          unbounded,
          mid-current-page,
          first-current-page,
          last-current-page,
          open-current-page,
        ]
      cues:
        default: The current page has a filled box while the other pages have a faint outline.
        first-page: The current page has a filled box while the other pages have a faint outline.
        last-page: The current page has a filled box while the other pages have a faint outline.
        unbounded: The current page has a filled box while the other pages have a faint outline.
        mid-current-page: The current page has a filled box while the other pages have a faint outline.
        first-current-page: The current page has a filled box while the other pages have a faint outline.
        last-current-page: The current page has a filled box while the other pages have a faint outline.
        open-current-page: The current page has a filled box while the other pages have a faint outline.
      distinct:
        - [mid-current-box, mid-page-box]
        - [first-current-box, first-page-box]
        - [last-current-box, last-page-box]
        - [open-current-box, open-page-box]
    focus-visible:
      cases: [default, first-page, last-page, unbounded]
    keyboard:
      cases: [default, first-page, last-page, unbounded]
    name-role-state:
      cases: [default, first-page, last-page, unbounded]
    target-size:
      cases: [default, first-page, last-page, unbounded]
    reflow:
      cases: [default, first-page, last-page, unbounded]
    text-resize:
      cases: [default, first-page, last-page, unbounded]
    text-spacing:
      cases: [default, first-page, last-page, unbounded]
    forced-colours:
      cases:
        [
          default,
          first-page,
          last-page,
          unbounded,
          mid-current-page,
          first-current-page,
          last-current-page,
          open-current-page,
        ]
      regions:
        [
          mid-current-box,
          mid-page-box,
          first-current-box,
          first-page-box,
          last-current-box,
          last-page-box,
          open-current-box,
          open-page-box,
          mid-prev-icon,
          mid-next-icon,
          first-next-icon,
          last-prev-icon,
          open-prev-icon,
          open-next-icon,
        ]
      distinct:
        - [mid-current-box, mid-page-box]
        - [first-current-box, first-page-box]
        - [last-current-box, last-page-box]
        - [open-current-box, open-page-box]
    reduced-motion:
      cases: [default, first-page, last-page, unbounded]
guarantees:
  - id: row-layout
    claim: The list is a centred row with no list markers or left padding that wraps onto further centred rows, 8 px apart, when it does not fit its container, and each list item is 40 px tall and at least 40 px wide with 4 px of margin on each side.
  - id: page-link-style
    claim: Each numbered page button (`pathable-pagination__button`) has a 1 px border in a faint tint of the text colour, 4 px rounded corners, 8 px of padding and the theme link colour, and on hover or focus its text and border change to the darker hover colour.
  - id: arrows-hidden-narrow
    claim: The previous and next items (`pathable-pagination__arrow`) are hidden below a viewport width of 640 px, where the page links are the only way to move, and shown from 640 px.
  - id: touch-target
    claim: At a viewport width of 640 px or narrower, and on a coarse pointer at any width, every button and arrow link is at least 44 px wide and 44 px tall.
  - id: overflow-mark
    claim: The overflow item (`pathable-pagination__overflow`) has 8 px of padding and its text cannot be selected.
  - id: current-page
    claim: A numbered page button with the pathable-current class has a solid background in the theme's dark colour, white text and no visible border, and keeps that look on hover and focus.
  - id: focus-ring
    claim: "A focused page button, arrow link or current page button draws a 4 px outline in Bright Blue Brooks, #4899e8, on the pagination's white background, whatever surface the pagination sits in."
  - id: arrow-spacing
    claim: From a viewport width of 640 px the previous link has 20 px of margin after it and the next link has 20 px of margin before it.
  - id: arrow-icon-size
    claim: The arrow icons inside the previous and next links are 18 px wide and 18 px tall.
---

# Pagination

A row of page links for moving through a long result set, with the current page
marked and previous and next links on wider screens. Put the class on a
`<nav>` that holds a list of page links. The class adds no state: the
application decides which page is current and what each link does.

## When to use

- A list of participants, cases or appointments that the application splits
  into numbered pages.
- A result set where the reader needs to jump to a page by number as well as
  step one page at a time.

Use something else when:

- the reader moves one step at a time through a short, known sequence: use a
  pair of `pathable-button` links;
- the items load as the reader scrolls or by a "show more" button: use a
  button, not page links;
- the trail shows where the page sits in the site: use `pathable-breadcrumb`.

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

<!-- package: styles -->

Each state is complete markup for one point in a result set. Copy the one
closest to what you need. Which links and overflow marks appear is the
application's choice; these follow the usual pattern: all pages when there are
seven or fewer, otherwise the first and last page, the pages beside the current
page and an overflow mark for each gap. The unbounded state is for a result set
whose last page is not known.

<!-- /package -->

<!-- package: react -->

Each state is one use of the component. The component chooses the items from
`currentPage` and `totalPages`, using the first of these rules that applies:

1. `totalPages` of seven or fewer: every page.
2. `totalPages` of eight or more and `currentPage` of 4 or less: pages 1 to 5,
   an overflow mark and the last page.
3. `totalPages` of eight or more and `currentPage` of `totalPages` − 3 or
   more: page 1, an overflow mark and the last five pages.
4. `totalPages` of eight or more otherwise: page 1, an overflow mark, the
   current page and the page either side of it, an overflow mark and the last
   page.
5. `totalPages` left out (unbounded): the pages from the larger of 1 and
   `currentPage` − 1 to `currentPage` + 2, then an overflow mark. When that
   run starts after page 1, page 1 comes first, followed by an overflow mark
   when two or more pages lie between them, or by page 2 when only page 2
   does.

Separately from the page items:

- The previous link shows when `currentPage` is more than 1. The next link
  shows when `currentPage` is less than `totalPages`, and always when
  unbounded.

<!-- /package -->

<!-- examples -->

## Variants

The pagination has no modifier classes. The first page, the last page and an
unbounded result set differ in which items the markup holds, not in classes.

## Composition

<!-- package: styles -->

- `pathable-pagination`: the `<nav>`. Give it an `aria-label` that names what
  is being paged, such as `Participant list pages`.
- `pathable-pagination__list`: the `<ul>`. It takes no `role="list"`. Its
  items are page links in a labelled `<nav>`, not rows, so the explicit list
  role that marker-less lists of rows take does not apply, and Safari with
  VoiceOver may not announce the item count.
- `pathable-pagination__item`: one `<li>` per page button, arrow or overflow
  mark. Every item has it.
- `pathable-pagination__page-no`: added to each `<li>` that holds a numbered
  page button.
- `pathable-pagination__button`: the `<a>` of a numbered page, drawn as a
  bordered button. Its accessible name is its visible number ("9"). The last
  page adds hidden context after the number in a `pathable-sr-only` `<span>`,
  so its name is "24, last page". It has no `aria-label`.
- `pathable-pagination__arrow`: added to the previous and next `<li>`. They
  are hidden below 640 px, so the numbered pages must be enough on their own.
- `pathable-pagination__link`: the `<a>` in each arrow item, drawn as plain
  link text. Its accessible name is "Previous page" or "Next page": the
  visible word followed by " page" in a `pathable-sr-only` `<span>`. It has no
  `aria-label`.
- `pathable-pagination__previous-page` and `pathable-pagination__next-page`:
  added to the previous and the next link, to space them from the page
  buttons.
- `pathable-pagination__link-text`: the `<span>` that holds the visible
  "Previous" or "Next" and, after it, the hidden " page" `<span>`, inside the
  arrow link beside the icon. It keeps the label on one line.
- `pathable-pagination__overflow`: an item that stands for pages left out. It
  holds the `…` in a `<span aria-hidden="true">` and the accessible text
  "ellipsis indicating non-visible pages" in a `pathable-sr-only` `<span>`,
  instead of an `aria-label` on the item.
- `pathable-current`: added to the numbered page button of the current page,
  together with `aria-current="page"`.
- Show the previous link only when there is a previous page, and the next link
  only when there is a next page. The first-page and last-page states show
  this.
- Arrows are `<svg>` elements with the `pathable-icon` class,
  `aria-hidden="true"` and `role="img"`, that reference the icon sprite with
  `<use href="/assets/img/sprite.svg#navigate_before">` or `#navigate_next`.
- The 640 px breakpoint follows the viewport, not the container.

<!-- /package -->

<!-- package: react -->

- The component renders the `<nav>`, the list, the items, the page buttons,
  the arrows, the overflow marks and the arrow icons with the classes of the
  fixtures. It marks the current page with `pathable-current` and
  `aria-current="page"`, adds the hidden last-page text and the hidden " page"
  after "Previous" and "Next", and shows the previous and next links only when
  there is a page to go to.
- The 640 px breakpoint follows the viewport, not the container.

<!-- /package -->

## Guarantees

The guarantees are the list in the front matter at the top of this page. The
pixel figures assume a 16 px root font size, and the breakpoint follows the
viewport.

<!-- accessibility -->

## The consumer owns

<!-- package: styles -->

- Which page is current, how many pages there are and where each link goes.
- The current page's mark: the `pathable-current` class and
  `aria-current="page"`, on the same link.
- Accessible names, in the page's language. Each name starts with the link's visible
  text, and any hidden context follows it in a `pathable-sr-only` `<span>` with
  the space inside the span, never an `aria-label` that replaces the visible
  text. A numbered page button's name is its number, which differs from every
  other link ("3"); the last page adds ", last page" ("24, last page"); and the
  arrow links add " page" ("Previous page", "Next page").
- The label of the `<nav>`, in the page's language. Two pagination
  landmarks on one page need different labels.
- Which items to show for a long set, and when to switch to the unbounded
  state.
- Focus after a page change: move it to the start of the new results when the
  page does not reload.

<!-- /package -->

<!-- package: react -->

- Which page is current, how many pages there are (`totalPages`, or none for
  the unbounded state) and where each link goes (`pageHref`).
- The label of the `<nav>` (`aria-label`), in the page's language. Two
  pagination landmarks on one page need different labels.
- The text in the page's language, through `text`, when it is not English.
- Focus after a page change: move it to the start of the new results when the
  page does not reload.

<!-- /package -->
