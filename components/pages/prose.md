---
name: Prose
slug: prose
kind: component
implementations:
  styles:
    behaviour: static
    visibility: public
  react:
    behaviour: static
    visibility: public
summary: A container that styles the plain headings, paragraphs, lists and tables inside it, for long-form text that carries no classes of its own.
styles-class: pathable-prose
variants: []
react:
  export: Prose
  props:
    - name: as
      description: The element the container renders as, `article`, `section` or `div`. Defaults to `div`, which carries no sectioning semantics; choose the one that fits the content.
    - name: children
      description: The content, written as plain headings, paragraphs, lists and tables that are direct children.
    - name: ref
      description: A ref to the container element.
accessibility:
  families:
    text-contrast:
      cases: [article, headings, nested-lists, with-table]
    non-text-contrast:
      not-applicable: 'The container draws no graphic or control boundary: its headings, paragraphs, lists and tables carry their meaning in text and native structure.'
    colour-alone:
      not-applicable: The component shows no state.
    focus-visible:
      cases: [article, headings, nested-lists, with-table]
    keyboard:
      cases: [article, headings, nested-lists, with-table]
    name-role-state:
      cases: [article, headings, nested-lists, with-table]
    target-size:
      cases: [article, headings, nested-lists, with-table]
    reflow:
      cases: [article, headings, nested-lists, with-table]
    text-resize:
      cases: [article, headings, nested-lists, with-table]
    text-spacing:
      cases: [article, headings, nested-lists, with-table]
    forced-colours:
      cases: [article, headings, nested-lists, with-table]
    reduced-motion:
      cases: [article, headings, nested-lists, with-table]
guarantees:
  - id: base-type
    claim: The container sets the body typeface, Nunito, at 1rem (the sm size) with a line height of 1.6 for the text inside it.
  - id: paragraph-measure
    claim: A paragraph that is a direct child has a line height of 1.6 and is at most 68ex wide, and longer text wraps inside that width.
  - id: heading-scale
    claim: Direct-child headings h1 to h6 are 1.5rem, 1.13rem, 1.13rem, 1rem, 0.88rem and 0.75rem (the lg, md, md, sm, 2xs and 3xs sizes), with a margin of 0 and a line height of 1.4, and an h6 is uppercase with 0.025em letter spacing.
  - id: heading-weight
    claim: Direct-child headings h1 to h5 are set at weight 400, the normal weight.
  - id: block-rhythm
    claim: A direct child that follows another has a top margin of 1em, and a heading that follows another child has a top margin of 1.5em.
  - id: list-rules
    claim: A list that is a direct child has a 1em top and bottom margin, 3ch of left padding and a line height of 1.6, and its items have a 0.25em bottom margin and a width of at most 68ex.
  - id: table-rules
    claim: A table that is a direct child has the body typeface at 1rem (the sm size), collapsed borders and a 1.25rem top and bottom margin.
  - id: heading-typeface
    claim: A direct-child heading is set in the heading typeface at weight 400, Fredoka Regular.
  - id: text-colour
    claim: "The container sets the theme text colour (PathAble Blue, #00365c), which its direct children take; inside a dark background, an alert, a site alert, a footer section, a card container, a summary box, the bg-primary, bg-primary-vivid, bg-secondary, bg-success, bg-error and bg-accent-cool utilities or a text colour utility, it takes that container's text colour instead."
---

# Prose

A container that styles the plain headings, paragraphs, lists and tables inside it, for long-form text that carries no classes of its own. Put the class on one element, such as a `<section>` or `<article>`, and write ordinary HTML inside it. The rules reach the container's direct children, so wrapping an element in a `<div>` inside the container removes its styling.

## When to use

- Body text that a person or a content system writes without marking up each
  element, such as a participant guide, a help article or rendered Markdown.
- A page of running text that mixes headings, paragraphs, lists and a table
  and needs consistent spacing between them.

Use something else when:

- the content is a component, such as a card or an alert: give it its own
  component class;
- you need a single list with spacing and nothing else: use `pathable-list`;
- you need only a paragraph or an intro: use `pathable-paragraph` or
  `pathable-intro`.

## Example

<!-- package: styles -->

Load the stylesheet once in the application; no JavaScript is needed:

```css
@import '@pathableai/styles';
```

<!-- /package -->

<!-- package: react -->

The CSS, including that for `pathable-intro`, comes from the root stylesheet
`@pathableai/react/styles.css`; no JavaScript is needed.

<!-- /package -->

<!-- css-files -->

<!-- example: article -->

## States

Each state is complete markup for one use of the container. Copy the one
closest to what you need.

<!-- examples -->

## Variants

`pathable-prose` has no modifier classes. Sortable table headers need
JavaScript and are not part of this component.

The headings h1 to h5 have weight 400 (normal). The sizes, line heights and
spacing are relative to the container's font size.

## Composition

<!-- package: styles -->

- Write plain elements as direct children: `<h1>` to `<h6>`, `<p>`, `<ul>`,
  `<ol>` and `<table>`. They take the container's rules without a class.
- An introduction paragraph can carry `pathable-intro`.
- A list placed directly in the container takes the prose list rules, not
  only the `pathable-list` rules. `pathable-card-group`,
  `pathable-collection` and `pathable-process-list` placed in a container are
  affected: their own list and card spacing is kept, as their `inside-prose`
  guarantees state. An unstyled `pathable-list` (`pathable-list--unstyled`)
  keeps no markers, indent, outer margin or item width limit, as the list's
  `inside-prose` guarantee states.
- Give a table a `<caption>`, a `<thead>` and a `<tbody>`, and `scope` on its
  header cells. A table with `pathable-table` classes keeps those classes' own
  styling. A table that can be wider than the column goes in the scrollable
  container with `pathable-table`, as the table page describes, and then takes
  the table's own styling.
- Nest lists inside the `<li>` they belong to. Each level keeps the prose list
  spacing.
- Keep headings in order, with one `<h1>` for the page.

<!-- /package -->

<!-- package: react -->

- Write plain elements as direct children: `<h1>` to `<h6>`, `<p>`, `<ul>`,
  `<ol>` and `<table>`. They take the container's rules without a class.
- An introduction paragraph can carry `pathable-intro`: write
  `<p className="pathable-intro">`. Its CSS comes from
  the root stylesheet `@pathableai/react/styles.css`.
- `Prose` renders one element around its children. Choose it with `as`:
  `article`, `section` or `div`, which is the default. Native attributes and
  `className` pass through; `className` is added after the component class.
- Write the elements as direct children of `Prose`: wrapping one in a `<div>`
  removes its styling. A link inside the text is a `Link`.
- A list placed directly in the container takes the prose list rules, not
  only the `pathable-list` rules. `pathable-card-group`,
  `pathable-collection` and a `ProcessList` placed in a container are
  affected: their own list and card spacing is kept, as their `inside-prose`
  guarantees state. An unstyled `pathable-list` (`pathable-list--unstyled`)
  keeps no markers, indent, outer margin or item width limit, as the list's
  `inside-prose` guarantee states.
- Give a table a `<caption>`, a `<thead>` and a `<tbody>`, and `scope` on its
  header cells. A `Table` keeps its own styling.
- Nest lists inside the `<li>` they belong to. Each level keeps the prose list
  spacing.
- Keep headings in order, with one `<h1>` for the page.

<!-- /package -->

Inside `pathable-dark-background`, the text and links of this component are white and pale on the dark surface; on a light surface nested in the container (a card, summary box, table cells, breadcrumb, pagination, alert body, `bg-white` or another light background utility) they keep the colours they have outside it; a table caption in it keeps its own dark colour, so put the table on a light surface.

## Guarantees

The guarantees are the list in the front matter at the top of this page.

The 68ex limit applies to each paragraph and list item, not to the container,
so the container can be as wide as its parent.

<!-- accessibility -->

## The consumer owns

<!-- package: styles -->

- The heading levels and their order, and a single `<h1>` per page.
- Writing real lists, headings and tables rather than styled `<div>`s.
- A caption and `scope` attributes on tables, and keeping them short enough to
  read at the widths you support.
- The width of the container and the space around it.
- The wording of the content, in plain language.
- The accessibility claims hold on the white page surface the fixtures use.
  Text contrast on any other surface the application puts behind the
  container is the application's.
- A table wider than its column goes in the scrollable container, so the page
  does not scroll sideways at 320 px or with 200 % text.
- The claims cover the container's own rules, on its examples. No example
  shows a table placed directly in the container without `pathable-table`, so
  the contrast, reflow and forced colours of such a table are the
  application's. Links, a `pathable-table` and other components inside the
  container carry their own claims.

<!-- /package -->

<!-- package: react -->

- The heading levels and their order, and a single `<h1>` per page.
- Writing real lists, headings and tables rather than styled `<div>`s.
- A caption and `scope` attributes on tables, and keeping them short enough to
  read at the widths you support.
- The width of the container and the space around it.
- The wording of the content, in plain language.
- Choosing the element with `as`: `article` for content that stands alone,
  `section` for a part of a page, `div` when neither fits.

<!-- /package -->
