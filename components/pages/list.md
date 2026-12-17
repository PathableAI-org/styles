---
name: List
slug: list
kind: component
implementations:
  styles:
    behaviour: static
    visibility: public
  react:
    behaviour: static
    visibility: public
summary: Vertical spacing, indent and line length for a plain bulleted or numbered list of text.
styles-class: pathable-list
variants:
  - axis: marker
    default: default
    values:
      - value: default
        description: The browser's bullets or numbers, a 3ch indent and spacing around the list
        styles: none
        react:
          prop: marker
          value: default
      - value: unstyled
        description: No markers, no indent and no outer margin, for items that read as separate lines
        styles: pathable-list--unstyled
        react:
          prop: marker
          value: unstyled
react:
  export: List
  props:
    - name: as
      description: The element the list renders as, `ul` or `ol`. Defaults to `ul`.
    - name: children
      description: The `<li>` items, as application content.
    - name: aria-label
      description: The name of the list. Required with `marker="unstyled"` unless `aria-labelledby` is set.
    - name: aria-labelledby
      description: The id of the element that names the list. Required with `marker="unstyled"` unless `aria-label` is set.
    - name: ref
      description: A ref to the list element.
accessibility:
  families:
    text-contrast:
      cases: [inside-prose, ordered, unordered, unstyled]
    non-text-contrast:
      not-applicable: "The list draws no graphic or control boundary needed to understand it: its bullets and numbers are the browser's own list markers, drawn in the list's text colour, and the list's text and native structure carry its meaning."
    colour-alone:
      not-applicable: The component shows no state.
    focus-visible:
      cases: [inside-prose, ordered, unordered, unstyled]
    keyboard:
      cases: [inside-prose, ordered, unordered, unstyled]
    name-role-state:
      cases: [inside-prose, ordered, unordered, unstyled]
    target-size:
      cases: [inside-prose, ordered, unordered, unstyled]
    reflow:
      cases: [inside-prose, ordered, unordered, unstyled]
    text-resize:
      cases: [inside-prose, ordered, unordered, unstyled]
    text-spacing:
      cases: [inside-prose, ordered, unordered, unstyled]
    forced-colours:
      cases: [inside-prose, ordered, unordered, unstyled]
    reduced-motion:
      cases: [inside-prose, ordered, unordered, unstyled]
guarantees:
  - id: block-spacing
    claim: The list has a top and bottom margin of 1em, and a list that is the last child of its parent has no bottom margin.
  - id: indent
    claim: The list has a left padding of 3ch and a line height of 1.6, and keeps the browser's own bullets or numbers.
  - id: item-spacing
    claim: Each item has a bottom margin of 0.25em, and the last item has none.
  - id: line-length
    claim: Each item is at most 68ex wide, and longer text wraps inside that width.
  - id: nested-list
    claim: A list nested inside an item of the list has a top margin of 0.25em.
  - id: unstyled-markers
    claim: With the unstyled modifier, the list has no bullets or numbers, no left padding and no top or bottom margin, and its items have no bottom margin and no width limit.
  - id: inside-prose
    claim: A list with the unstyled modifier that is a direct child of pathable-prose renders the same as one outside it, with no markers, no left padding, no top or bottom margin, and items with no bottom margin and no width limit.
---

# List

Vertical spacing, indent and line length for a plain bulleted or numbered list
of text. Put the class on a `<ul>` or an `<ol>`. The class sets no font, no
colour and no marker style; the list keeps the browser's bullets or numbers and
the text styles it inherits. The unstyled modifier takes the markers away.

## When to use

- A short run of related points or steps in running text, such as the
  documents a participant needs to bring.
- A numbered sequence that needs nothing more than numbers.

Use something else when:

- each step needs a heading, a numbered marker and a line joining the steps:
  use `pathable-process-list`;
- each item has an image, a heading and metadata: use `pathable-collection`;
- each item leads with an icon: use `pathable-icon-list`.

## Example

<!-- package: styles -->

Load the stylesheet once in the application; no JavaScript is needed:

```css
@import '@pathableai/styles';
```

<!-- /package -->

<!-- css-files -->

<!-- example: unordered -->

## States

Each state is complete markup for one use of the list. Copy the one closest to
what you need.

<!-- examples -->

## Variants

<!-- package: styles -->

Add at most one modifier class to `pathable-list`. The same class works on
`<ul>` and `<ol>`; the element decides whether items are bulleted or numbered,
so bulleted and numbered lists are not variants.

<!-- /package -->

<!-- package: react -->

Set at most one value on the `marker` prop. Set `as` to `ul` or `ol`; the
element decides whether items are bulleted or numbered, so bulleted and
numbered lists are not variants.

<!-- /package -->

<!-- variants -->

Every value is relative to the list's own font size (`em`, `ch`, `ex`), so the
spacing scales with the text it inherits.

## Composition

- Use only `<li>` children. There are no element classes; the rules reach the
  `<li>` elements directly.
- A list nested inside an item gets the 0.25em top margin, 0.25em between its
  items and the 68ex item width without the class. Its indent is then the
  browser's default, not 3ch.
- The list can sit anywhere text does, including inside `pathable-prose` and
  `pathable-card`.

Inside `pathable-dark-background`, the text and links of this component are white and pale on the dark surface; on a light surface nested in the container (a card, summary box, table cells, breadcrumb, pagination, alert body, `bg-white` or another light background utility) they keep the colours they have outside it.

## Guarantees

The guarantees are the list in the front matter at the top of this page.

The 68ex limit applies to each item, not to the list, so the list itself can be
as wide as its container.

<!-- accessibility -->

## The consumer owns

<!-- package: styles -->

- Choosing `<ol>` when order matters and `<ul>` when it does not; screen
  readers announce the list type and the number of items.
- Keeping each item short, and writing items in parallel form.
- List semantics for an unstyled list. Some browsers stop announcing a list
  whose items draw no markers, so give an unstyled `<ul>` `role="list"` and a
  name (`aria-label` or `aria-labelledby`), as the states here do.
- Layout around the list: the width of its container and the spacing between
  the list and the content around it.
- The colour contrast of the list's text against its background. The list sets
  no colour, so its text takes the colour it inherits: in the examples, the
  browser's black on its own and the prose text colour, PathAble Blue, inside
  `pathable-prose`. The accessibility claims hold for those colours on the
  white page surface the examples use; the contrast of any other text colour
  or surface is the application's to check.
- The bullets and numbers. The claims do not measure them; they are the
  browser's markers and take the list's text colour, so their contrast follows
  the text's. Any `list-style-type`, `::marker` colour or other marker styling
  the application sets is the application's to check.

<!-- /package -->

<!-- package: react -->

- Choosing `as="ol"` when order matters and `as="ul"` when it does not; screen
  readers announce the list type and the number of items.
- Keeping each item short, and writing items in parallel form.
- The name of an unstyled list: the component renders `role="list"` itself and
  requires `aria-label` or `aria-labelledby`; it does not accept `role`.
- Layout around the list: the width of its container and the spacing between
  the list and the content around it.

<!-- /package -->
