---
name: Summary box
slug: summary-box
kind: component
implementations:
  styles:
    behaviour: static
    visibility: public
  react:
    behaviour: static
    visibility: public
summary: A bordered box with a heading and a short body that gives a reader the key points to know or act on.
styles-class: pathable-summary-box
variants: []
react:
  export: SummaryBox
  props:
    - name: heading
      description: The heading, which names the region. Required; give `headingLevel` with it.
    - name: headingLevel
      description: The heading level, `2` to `6`. Required, with no default; choose the level that fits the page outline.
    - name: headingId
      description: The heading's `id`, used as given. Generated when left out or empty.
    - name: children
      description: The text, such as a `List`, paragraphs or plain text.
    - name: bodyClassName
      description: Utility classes on the body.
    - name: headingClassName
      description: Utility classes on the heading.
    - name: textClassName
      description: Utility classes on the text.
    - name: ref
      description: A ref to the section.
accessibility:
  families:
    text-contrast:
      cases: [default, following-content, text-only]
    non-text-contrast:
      not-applicable: 'The box draws no graphic or control boundary needed to understand or operate it: its heading and text carry the content, and its border and fill only group it. A link in it is identified by its text.'
    colour-alone:
      not-applicable: The component shows no state.
    focus-visible:
      cases: [default, following-content, text-only]
    keyboard:
      cases: [default, following-content, text-only]
    name-role-state:
      cases: [default, following-content, text-only]
    target-size:
      cases: [default, following-content, text-only]
    reflow:
      cases: [default, following-content, text-only]
    text-resize:
      cases: [default, following-content, text-only]
    text-spacing:
      cases: [default, following-content, text-only]
    forced-colours:
      cases: [default, following-content, text-only]
    reduced-motion:
      cases: [default, following-content, text-only]
guarantees:
  - id: box-surface
    claim: The box has 24 px of padding on every side, a 1 px solid border and 4 px rounded corners, on a light information-blue background with the theme text colour.
  - id: heading
    claim: The heading has no top margin and an 8 px bottom margin, and is set in the larger heading size of the component, not the browser's default for its element.
  - id: text-margins
    claim: The text has no top or bottom margin, so a paragraph or list in it adds no space of its own above or below.
  - id: following-gap
    claim: A box that follows another element in the same parent starts 16 px below it; a box that is the first child of its parent has no top margin.
  - id: list-last-margin
    claim: A pathable-list that is the last child of the text has no bottom margin, so the box's 24 px padding is the only space below the last item.
  - id: link-colours
    claim: A link in the box has the theme link colour with a contrast ratio of at least 4.5 to 1 against the box background, and a different colour while hovered.
  - id: focus-ring
    claim: 'A focused pathable-summary-box__link draws a 2 px solid outline 2 px outside it in PathAble Blue, #00365c, which has a contrast ratio of at least 3 to 1 against the box background; in forced-colours mode the outline is the system Highlight colour.'
---

# Summary box

<!-- package: styles -->

A bordered box with a heading and a short body that gives a reader the key
points to know or act on. Put the class on a `<section>` with an `aria-labelledby` that points at the
heading; a named section is a region landmark. Inside it, a
`pathable-summary-box__body` holds a `pathable-summary-box__heading` and a
`pathable-summary-box__text`.

<!-- /package -->

<!-- package: react -->

A bordered box with a heading and a short body that gives a reader the key
points to know or act on. `SummaryBox` renders a `<section>` whose
`aria-labelledby` points at the heading, which it gives a generated `id`; a
named section is a region landmark. Inside it, a body holds the heading and
the text.

<!-- /package -->

## When to use

- A few facts a participant must know before an appointment, such as what to
  bring and how to reschedule.
- The one or two next steps on a page, set apart from the running text.
- A short recap of what changed in a plan or a case record.

Use something else when:

- the message is an alert, a success or an error: use the alert component;
- the content is a set of links to other pages: use navigation;
- the content is long or dense: use plain content under a heading, or
  `pathable-process-list` for ordered steps;
- the content is a form or a group of fields: use `pathable-fieldset`.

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

Each state is complete markup for one use of the box. Copy the one closest to
what you need.

<!-- examples -->

## Variants

The box has no modifier classes: there is one look. Change its content, not its
class.

## Composition

<!-- package: styles -->

- `pathable-summary-box`: the `<section aria-labelledby>`, the box
  itself.
- `pathable-summary-box__body`: the `<div>` inside the box that holds the
  heading and the text.
- `pathable-summary-box__heading`: the heading, an `<h3>` in the examples,
  with a literal `id` that the box's `aria-labelledby` names. Choose the level
  that follows the page's heading outline.
- `pathable-summary-box__text`: the body text. It is a `<div>` that holds a
  `pathable-list` or paragraphs.
- `pathable-summary-box__link`: a link inside the text, in the box's own link
  colours, with the PathAble focus ring in PathAble Blue. A plain
  `pathable-link` also works but does not follow the box background, and it
  draws its own link ring in PathAble Blue.
- `pathable-list`: the list of key points. A `pathable-list` that ends the
  text adds no bottom margin.
- A box that follows a sibling is 16 px below it. Set another gap with a margin
  utility when the page needs one.

<!-- /package -->

<!-- package: react -->

- `SummaryBox`: the `<section>`, the box itself, named by its heading
  through `aria-labelledby`, which the component sets. `ref`, `className` and
  native attributes go to the section.
- The body: the `<div>` inside the box that holds the heading and the text.
- `heading` and `headingLevel`: the heading, an `<h3>` in the examples, with a
  generated `id` that the section names. Choose the level that follows the
  page's heading outline. Pass `headingId` when you need a known `id`.
- `children`: the body text, rendered in a `<div>`. It holds a `List` or
  paragraphs.
- `pathable-summary-box__link`: a link inside the text, in the box's own link
  colours, with the PathAble focus ring in PathAble Blue. Write it as a plain
  `<a className="pathable-summary-box__link">`. A plain `Link` also works but
  does not follow the box background, and it draws its own link ring in
  PathAble Blue.
- `List`: the list of key points. A list that ends the text adds no bottom
  margin.
- A box that follows a sibling is 16 px below it. Set another gap with a margin
  utility when the page needs one.

<!-- /package -->

Inside `pathable-dark-background`, a summary box is a light surface, so its text and links keep the colours they have outside the container, while text and links directly on the dark surface are white and pale.

## Guarantees

The guarantees are the list in the front matter at the top of this page. The
colours are fixed when the package is built. The pixel figures on this page
assume a 16 px root font size.

<!-- accessibility -->

## The consumer owns

<!-- package: styles -->

- The region's name. The box is a `<section>`, a region landmark named by its heading
  through `aria-labelledby`. Give each heading a literal `id` that is unique
  on the page. Keep to two or three boxes on a page, because each is a
  landmark.
- The heading level, which must follow the page outline.
- The content: keep it short, and put the most important point first.
- Link targets, and link text that makes sense out of context.
- Anything else put in the box. The accessibility claims cover the heading, the
  text, a `pathable-list` and the `pathable-summary-box__link` links in the
  text, as the examples show them; other content, and a plain `pathable-link`
  on the box background, is yours to check.
- The surface around the box. The claims hold on the white page surface the
  examples use; the box's own fill, text, link and focus ring colours do not
  depend on it.

<!-- /package -->

<!-- package: react -->

- The heading level, through `headingLevel`, which must follow the page
  outline. The component generates the heading `id` and names the region; keep
  to two or three boxes on a page, because each is a landmark. Pass `headingId`
  only when you need a known `id`.
- The content: keep it short, and put the most important point first.
- Link targets, and link text that makes sense out of context.

<!-- /package -->
