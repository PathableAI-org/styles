---
name: Process list
slug: process-list
kind: component
implementations:
  styles:
    behaviour: static
    visibility: public
  react:
    behaviour: static
    visibility: public
summary: A numbered sequence of steps, each with a circled number and a heading, joined by a vertical line.
styles-class: pathable-process-list
variants: []
react:
  export: ProcessList
  props:
    - name: items
      description: The steps, top step first, at least one. Each is `{ heading, description?, className?, headingClassName? }`; `description` is the content after the heading and is omitted for a title-only step, and the two class names take utilities for the item and the heading.
    - name: headingLevel
      description: The heading level of every step title, `2` to `6`, or `'p'` for a title that is not a heading. Required; choose the level that fits the page outline.
    - name: ref
      description: A ref to the ol element.
accessibility:
  regions:
    - id: custom-size-marker
      fixture: custom-size
      selector: '.pathable-process-list__item:nth-child(1)'
      pseudo: before
    - id: default-marker
      fixture: default
      selector: '.pathable-process-list__item:nth-child(1)'
      pseudo: before
    - id: heading-level-marker
      fixture: heading-level
      selector: '.pathable-process-list__item:nth-child(1)'
      pseudo: before
    - id: no-body-text-marker
      fixture: no-body-text
      selector: '.pathable-process-list__item:nth-child(1)'
      pseudo: before
  families:
    text-contrast:
      cases: [custom-size, default, heading-level, no-body-text]
    non-text-contrast:
      cases: [custom-size, default, heading-level, no-body-text]
      regions:
        [
          custom-size-marker,
          default-marker,
          heading-level-marker,
          no-body-text-marker,
        ]
    colour-alone:
      not-applicable: The component shows no state.
    focus-visible:
      cases: [custom-size, default, heading-level, no-body-text]
    keyboard:
      cases: [custom-size, default, heading-level, no-body-text]
    name-role-state:
      cases: [custom-size, default, heading-level, no-body-text]
    target-size:
      cases: [custom-size, default, heading-level, no-body-text]
    reflow:
      cases: [custom-size, default, heading-level, no-body-text]
    text-resize:
      cases: [custom-size, default, heading-level, no-body-text]
    text-spacing:
      cases: [custom-size, default, heading-level, no-body-text]
    forced-colours:
      cases: [custom-size, default, heading-level, no-body-text]
      regions:
        [
          custom-size-marker,
          default-marker,
          heading-level-marker,
          no-body-text-marker,
        ]
    reduced-motion:
      cases: [custom-size, default, heading-level, no-body-text]
guarantees:
  - id: numbered-marker
    claim: Each item shows its position in the list, starting at 1, as a number centred in a white circle 2.5rem across overall, including its 0.25rem PathAble Blue border.
  - id: connector
    claim: Every item but the last has a 0.5rem left border in lighter PathAble Blue that runs from its marker to the next, centred under the markers, and the last item's border is transparent.
  - id: item-spacing
    claim: Each item has 2rem of bottom padding and 2rem of left padding inside its border, and is at most 72ex wide.
  - id: no-native-markers
    claim: The list shows no browser bullets or numbers, its padding is 20px at the top and none on the right or bottom, and its left padding is 1rem.
  - id: inside-prose
    claim: A list that is a direct child of pathable-prose renders the same as one outside it, with the same list padding, item spacing, markers and connector line.
  - id: heading-style
    claim: The heading is 1.5rem (the lg size), PathAble Blue (#00365c), with no margin, and the element after it has a 0.25rem top margin.
  - id: heading-typeface
    claim: The heading is set in the brand heading typeface at normal weight, Fredoka Regular, with weight 400.
  - id: custom-size
    claim: A type or spacing utility on an item, a heading or a description, such as font-sans-xl, line-height-sans-1, font-sans-lg or padding-bottom-4, sets that element's size or spacing in place of the list's own.
---

# Process list

A numbered sequence of steps, each with a circled number and a heading, joined
by a vertical line. Put the class on an `<ol>`. The numbers are drawn by the
stylesheet from the item order, so they always run 1, 2, 3 without gaps.

## When to use

- A short sequence a person goes through in order, such as applying for an
  adjustment or setting up an account, where each step has a name and a few
  sentences.

Use something else when:

- the steps are one line each with no heading: use `pathable-list` on an
  `<ol>`;
- the person is moving through the steps of a form and needs to see which one
  they are on: use `pathable-step-indicator`;
- the items are not ordered: use `pathable-collection` or `pathable-list`.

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

Each state is complete markup for one use of the list. Copy the one closest to
what you need.

<!-- examples -->

## Variants

<!-- package: styles -->

`pathable-process-list` has no modifier classes. The states above differ only
in what goes inside each item:

- With description text: a heading followed by a `<p>`, a `<ul>` or both.
- Without description text: a title alone. The title may be a `<p>` with the
  heading class and type utilities, as in the no-text example, and the item
  keeps its bottom padding so steps are spaced the same way.
- Heading level: `<h2>`, `<h3>`, `<h4>` and so on look the same, because the
  class sets the size. Put the class on a real heading element where the steps
  should be listed by heading navigation.
- Custom size: type and spacing utilities on the heading, the description and
  the item make the steps larger, as in the custom-size example.

<!-- /package -->

<!-- package: react -->

`ProcessList` has no variant props. The states above differ only in the items
and `headingLevel`:

- With description text: pass a `description` of a `<p>`, a `<ul>` or both.
- Without description text: pass only a `heading`. Use `headingLevel="p"` for
  a title that is not a heading, with type utilities in `headingClassName`,
  and keep the bottom padding in `className` so steps are spaced the same way.
- Heading level: `2`, `3`, `4` and so on look the same, because the class
  sets the size. Use a real heading level where the steps should be listed by
  heading navigation.
- Custom size: type and spacing utilities in `headingClassName`, in `className`
  and on the description's elements make the steps larger, as in the
  custom-size example.

<!-- /package -->

The heading typeface is Fredoka at weight 400 (normal). The marker ring, the
numeral and the heading are PathAble Blue (`#00365c`), and the connector line is
its lightest grade (`#e6ebef`).

## Composition

<!-- package: styles -->

- `pathable-process-list__item` goes on each `<li>`. The number, the circle and
  the line are drawn on the item; an `<li>` without the class gets none of
  them and does not advance the count.
- `pathable-process-list__heading` goes on a heading element at the top of each
  item. Choose the level that fits the page outline. It also works on a `<p>`
  for a step title that is not a heading.
- Put the step's description in ordinary elements after the heading, such as a
  `<p>` or a `<ul>`. A `<ul>` inside an item gets disc bullets and 0.25rem
  between its items. The first and last child of an item have no outer margin.
- The markers are placed against the list's left edge. Do not add left padding
  to the list, or the markers and the line come apart.
- The list's text is Nunito at 1rem (the sm size) with a line height of 1.6; the marker
  numbers are 1.5rem.

<!-- /package -->

<!-- package: react -->

- ProcessList renders the `<ol>` and one `<li>` per item, in order, with the
  heading element at the top of each.
- Set `headingLevel` to the level that fits the page outline. It applies to
  every step. `2` to `6` render a real heading; `'p'` renders a `<p>` title
  that is not a heading. The size is the same either way.
- Pass the step's description as `description`, in ordinary elements such as a
  `<p>` or a `<ul>`. Leave it out for a title-only step. A `<ul>` inside an
  item gets disc bullets and 0.25rem between its items. The first and last
  child of an item have no outer margin.
- Put type and spacing utilities on the item with `className`, on the heading
  with `headingClassName`, and on the description's own elements.
- The numbers, the circles and the line are drawn by the stylesheet; do not
  add numbers to the headings.
- The list's text is Nunito at 1rem (the sm size) with a line height of 1.6; the marker
  numbers are 1.5rem.
- The markers are placed against the list's left edge. Do not add left padding
  to the list with `className`, or the markers and the line come apart.
- Other `<ol>` attributes and `className` pass through, except `start`,
  `reversed`, `type` and `dangerouslySetInnerHTML`, which are not accepted (the
  numbering ignores the first three); `className` is added after the component
  class.

<!-- /package -->

Inside `pathable-dark-background`, the text and links of this component are white and pale on the dark surface; on a light surface nested in the container (a card, summary box, table cells, breadcrumb, pagination, alert body, `bg-white` or another light background utility) they keep the colours they have outside it.

## Guarantees

The guarantees are the list in the front matter at the top of this page. The
marker is sized as border-box so its 0.25rem border sits inside the 2.5rem,
which centres the connector line on it; a list directly inside `pathable-prose`
is given the same rules as one outside it; and the heading takes the Fredoka
Regular typeface. The pixel figures on this page assume a 16 px root font size.

<!-- accessibility -->

## The consumer owns

<!-- package: styles -->

- Accessibility. Keep the `<ol>`: the drawn numbers are decoration, and the
  list semantics are what tell a screen reader how many steps there are and
  which one it is reading. Do not repeat the number in the heading text.
- Heading levels that fit the page outline.
- Keeping each step short; a step that needs a form belongs on its own page.
- Layout around the list: its width and the space above and below it.
- The accessibility claims hold on the white page surface the fixtures use.
  The marker ring and the heading colour on any other surface the application
  puts behind the list are the application's.
- The claims cover the list's own rules, on its examples. The text, links and
  controls the application puts inside a step carry their own claims, and so
  does the contrast of any colour the application sets on a heading or a step
  with utilities.

<!-- /package -->

<!-- package: react -->

- Accessibility. The drawn numbers are decoration, and the list
  semantics are what tell a screen reader how many steps there are and which
  one it is reading. Do not repeat the number in the heading text.
- The heading level: `headingLevel`, a level that fits the page outline.
- Keeping each step short; a step that needs a form belongs on its own page.
- Layout around the list: its width and the space above and below it.

<!-- /package -->
