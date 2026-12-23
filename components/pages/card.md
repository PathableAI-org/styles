---
name: Card
slug: card
kind: component
implementations:
  styles:
    behaviour: static
    visibility: public
  react:
    behaviour: static
    visibility: public
summary: A bordered box with a heading, an optional image, a body and a footer action, for one item such as a service, an appointment or an event.
styles-class: pathable-card
variants:
  - axis: layout
    default: default
    values:
      - value: default
        description: Parts stacked in one column, with any image across the top
        styles: none
        react:
          prop: layout
          value: default
      - value: flag
        description: The image in a 15rem column beside the text, from a 40em viewport and a card at least 30rem wide
        styles: pathable-card--flag
        react:
          prop: layout
          value: flag
  - axis: header
    default: default
    values:
      - value: default
        description: The image first, above the heading
        styles: none
        react:
          prop: header
          value: default
      - value: header-first
        description: The heading first, above the image
        styles: pathable-card--header-first
        react:
          prop: header
          value: header-first
  - axis: media-side
    default: default
    values:
      - value: default
        description: The flag image on the left
        styles: none
        react:
          prop: mediaSide
          value: default
      - value: media-right
        description: The flag image on the right
        styles: pathable-card--media-right
        react:
          prop: mediaSide
          value: media-right
react:
  export: Card
  props:
    - name: heading
      description: The heading, rendered in the header. Required; give `headingLevel` with it.
    - name: headingLevel
      description: The heading level, `2` to `6`. Required, with no default; choose the level that fits the page outline.
    - name: media
      description: The image, such as `<img src="..." alt="" />`, rendered in the media box between the header and the body. Optional.
    - name: mediaPlacement
      description: Where the image sits, `default` (across the card), `inset` (inside the card padding) or `exdent` (over the container border). Only with `media`.
    - name: exdentParts
      description: Adds the exdent modifier to the header, body and footer, so each part extends over the container border.
    - name: children
      description: The body content, such as one paragraph.
    - name: footer
      description: The action, such as a `Button`, rendered in the footer. Omitted, the card has no footer.
    - name: containerClassName
      description: Utility classes on the container.
    - name: headerClassName
      description: Utility classes on the header.
    - name: headingClassName
      description: Utility classes on the heading.
    - name: mediaClassName
      description: Utility classes on the media. Only with `media`.
    - name: imgClassName
      description: Utility classes on the image box. Only with `media`.
    - name: bodyClassName
      description: Utility classes on the body.
    - name: footerClassName
      description: Utility classes on the footer.
    - name: ref
      description: A ref to the list item.
  additional-exports:
    - export: CardGroup
      classes:
        - pathable-card-group
      props:
        - name: children
          description: The cards. Each `Card` is already a list item.
        - name: aria-label
          description: The name of the list. Required unless `aria-labelledby` is set.
        - name: aria-labelledby
          description: The id of the element that names the list. Required unless `aria-label` is set.
        - name: ref
          description: A ref to the list element.
accessibility:
  families:
    text-contrast:
      cases:
        [
          default,
          exdent-media,
          exdent-parts,
          flag,
          flag-inset-media,
          flag-narrow,
          header-first,
          inset-media,
          inside-prose,
          list,
          media,
          media-right,
          on-dark-background,
        ]
    non-text-contrast:
      not-applicable: 'The card draws no graphic or control boundary needed to understand or operate it: its heading, body text and action carry the item, and its container border and image box only group the parts. An image is content the application supplies.'
    colour-alone:
      not-applicable: The component shows no state.
    focus-visible:
      cases:
        [
          default,
          exdent-media,
          exdent-parts,
          flag,
          flag-inset-media,
          flag-narrow,
          header-first,
          inset-media,
          inside-prose,
          list,
          media,
          media-right,
          on-dark-background,
        ]
    keyboard:
      cases:
        [
          default,
          exdent-media,
          exdent-parts,
          flag,
          flag-inset-media,
          flag-narrow,
          header-first,
          inset-media,
          inside-prose,
          list,
          media,
          media-right,
          on-dark-background,
        ]
    name-role-state:
      cases:
        [
          default,
          exdent-media,
          exdent-parts,
          flag,
          flag-inset-media,
          flag-narrow,
          header-first,
          inset-media,
          inside-prose,
          list,
          media,
          media-right,
          on-dark-background,
        ]
    target-size:
      cases:
        [
          default,
          exdent-media,
          exdent-parts,
          flag,
          flag-inset-media,
          flag-narrow,
          header-first,
          inset-media,
          inside-prose,
          list,
          media,
          media-right,
          on-dark-background,
        ]
    reflow:
      cases:
        [
          default,
          exdent-media,
          exdent-parts,
          flag,
          flag-inset-media,
          flag-narrow,
          header-first,
          inset-media,
          inside-prose,
          list,
          media,
          media-right,
          on-dark-background,
        ]
    text-resize:
      cases:
        [
          default,
          exdent-media,
          exdent-parts,
          flag,
          flag-inset-media,
          flag-narrow,
          header-first,
          inset-media,
          inside-prose,
          list,
          media,
          media-right,
          on-dark-background,
        ]
    text-spacing:
      cases:
        [
          default,
          exdent-media,
          exdent-parts,
          flag,
          flag-inset-media,
          flag-narrow,
          header-first,
          inset-media,
          inside-prose,
          list,
          media,
          media-right,
          on-dark-background,
        ]
    forced-colours:
      cases:
        [
          default,
          exdent-media,
          exdent-parts,
          flag,
          flag-inset-media,
          flag-narrow,
          header-first,
          inset-media,
          inside-prose,
          list,
          media,
          media-right,
          on-dark-background,
        ]
    reduced-motion:
      cases:
        [
          default,
          exdent-media,
          exdent-parts,
          flag,
          flag-inset-media,
          flag-narrow,
          header-first,
          inset-media,
          inside-prose,
          list,
          media,
          media-right,
          on-dark-background,
        ]
guarantees:
  - id: group
    claim: The card group is a list with no bullets, margin or padding, and its cards are its direct list items.
  - id: inside-prose
    claim: A card group that is a direct child of pathable-prose renders the same as one outside it, with no list padding or bullets and the same card spacing.
  - id: box
    claim: 'The container is a white box with a 2 px solid #eef0f4 border, 0.5rem rounded corners and 0.5rem left and right margins, set in Nunito at 1rem (the sm size) with a line height of 1.6 in the theme text colour; the card itself draws no background, border or padding.'
  - id: card-spacing
    claim: A card has a bottom margin of 2.5rem below a 40em viewport and 2rem from 40em, including when it is the last child of its parent.
  - id: part-padding
    claim: The header, body and footer have 1.5rem of padding left and right; the header has 1.5rem above and 0.5rem below, the body 0.5rem above and below, and the footer 0.5rem above and 1.5rem below; the first part has 1.5rem above it and the last part 1.5rem below it.
  - id: heading-style
    claim: The heading is set in Fredoka Regular at 1.5rem (the lg size) with a line height of 1.2 and no margin, and a word wider than the card breaks instead of leaving it.
  - id: media-fit
    claim: Outside a flag card, the media is ordered before the other parts, so it sits at the top of the card, and its image is as wide as the container, cropped to cover the image box, which has a light grey background.
  - id: media-corners
    claim: In a card that is not a flag or header-first card, the image box is clipped and its top corners are rounded to 0.375rem, which is the container's radius less its border.
  - id: header-first
    claim: With the header-first modifier the header stays above the media, the media's top corners stay square, and the header and body each have 1rem of padding towards the media.
  - id: inset-media
    claim: Where the media is not a 15rem column, an inset media box has 1.5rem of padding above and on both sides; in the flag column layout it has 1.5rem above and below and on the outer side, and none beside the text. The image box inside it has square corners.
  - id: exdent-media
    claim: The exdent media modifier gives the media a negative 2 px margin on its left, right and top, so it covers the container border, which makes the image 4 px wider than the container's content box.
  - id: exdent-parts
    claim: The exdent modifiers on the header, body and footer give the part a negative 2 px margin on its left and right, so it covers the container border, and keep the content in line with the other parts.
  - id: flag-layout
    claim: With the flag modifier, from a 40em viewport and when the card is at least 30rem wide, which leaves room for the 15rem column beside a text column, the media is a 15rem column on the left that fills the card's height with overflow clipped, and the header, body and footer have a 15rem left margin; otherwise a flag card stacks like a card with media.
  - id: flag-image-fill
    claim: In a flag card whose media is a 15rem column, the image fills the column and is cropped to cover it, whatever the image's ratio.
  - id: media-right
    claim: A flag card with the media-right modifier whose media is a 15rem column has that column on the right and the 15rem margin on the right of the header, body and footer.
---

# Card

<!-- package: styles -->

A bordered box with a heading, an optional image, a body and a footer action,
for one item such as a service, an appointment or an event. Put
`pathable-card` on an `<li>` of a `<ul class="pathable-card-group">`, with one
`pathable-card__container` inside it. The card adds no role: the box you see
is the container, and the card itself only sets spacing.

<!-- /package -->

<!-- package: react -->

A bordered box with a heading, an optional image, a body and a footer action,
for one item such as a service, an appointment or an event. `Card` renders an
`<li>` with one container inside it, and goes in a `CardGroup`, which renders
the `<ul>` that holds the cards. The card adds no role: the box you see is the
container, and the card itself only sets spacing.

<!-- /package -->

## When to use

- A self-contained item a person can act on from the box itself, such as a
  service to learn about, a workshop to register for or an appointment to
  book.
- A set of items of similar weight, such as the services a programme offers,
  laid out in a card group.

Use something else when:

- the items are rows in a scannable list, each with a title and details:
  use `pathable-collection`.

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

Each state is complete markup for one use of the card. Copy the one closest
to what you need.

<!-- examples -->

## Variants

<!-- package: styles -->

Add at most one modifier class from each axis to `pathable-card`.

<!-- /package -->

<!-- package: react -->

Pass at most one value of each of the `layout`, `header` and `mediaSide` props;
each adds its modifier class.

<!-- /package -->
<!-- variants -->

<!-- package: styles -->

The media-side modifier is for a flag card. The media and the parts also take
element modifiers, set on the element and not on the card:
`pathable-card__media--inset` (the image inside the card padding),
`pathable-card__media--exdent` (the image over the container border), and
`pathable-card__header--exdent`, `pathable-card__body--exdent` and
`pathable-card__footer--exdent` (the part over the container border).

<!-- /package -->

<!-- package: react -->

The `mediaSide` prop is for a flag card: `media-right` type-checks only with
`layout="flag"`. The media and the parts also take element modifiers, set with
props on the card and not as variants: `mediaPlacement` (`inset`, the image
inside the card padding, or `exdent`, the image over the container border) and
`exdentParts` (the header, body and footer over the container border).

<!-- /package -->

The pixel figures on this page assume a 16 px root font size.

## Composition

<!-- package: styles -->

- `pathable-card-group`: a `<ul>` that holds the cards. A card is always one
  of its `<li>` items, including a single card.
- `pathable-card`: the outer block, on the `<li>`.
- `pathable-card__container`: the bordered box. Put every other part directly
  inside it.
- `pathable-card__header`: holds the heading. Put the heading, such as an
  `<h3>`, in `pathable-card__heading`. Pick the level that fits the page
  outline. The header comes first in the markup.
- `pathable-card__media`: holds a `pathable-card__img`, which holds an
  `<img>`. Whatever its place in the markup, the media is shown first, above
  the other parts, unless the card has the header-first modifier. Write it
  between the header and the body.
- `pathable-card__body`: the text, usually one paragraph.
- `pathable-card__footer`: the action, such as a `pathable-button` or a
  `pathable-link`. A card has one primary action.
- To lay several cards out, put them in one card group, as in the list state.
- Cards in a card group fill its width, one per row, unless a width or column
  class sets another width. Use column classes, such as `tablet:grid-col-6`,
  to lay cards out in a row.
- A flag or media-right card needs room for its 15rem column beside the text.
  It stacks like a card with media when it is narrower than 30rem, even from a
  40em viewport.
- From a 40em viewport, a flag card whose width comes from its content, such
  as one with `width-auto` or in a shrink-to-fit parent, is 30rem wide, or the
  viewport width if that is less. As a flex or grid item it shrinks to the space
  available and stacks below 30rem. A width or max-width class still sets
  another width.
- From a 40em viewport, a flag card is an unnamed inline-size query container.
  Container queries and `cqi` or `cqw` units written inside it resolve against
  the card.
- Some utilities do not apply: a margin-right utility on a lone button in a
  card footer; side padding, left margin and max-width utilities on a button
  directly in an exdent part; margin-top, margin-bottom and padding-left
  utilities on a card group placed directly in `pathable-prose`; and max-width
  and margin-bottom utilities on a card in that group.

<!-- /package -->

<!-- package: react -->

- `CardGroup`: the `<ul>` that holds the cards. It renders `role="list"` and
  requires `aria-label` or `aria-labelledby`. A card is always one of its
  items, including a single card.
- `Card`: the outer block, rendered as the `<li>`, with one container inside
  it. Native list item attributes, `ref` and `className` go to the `<li>`.
- `heading` and `headingLevel`: the heading in the header, which comes first
  in the markup. Pick the level that fits the page outline.
- `media`: an image, usually `<img src="..." alt="" />`, rendered in the media
  box. Whatever its place in the markup, the media is shown first, above the
  other parts, unless the card has `header="header-first"`. The component
  writes it between the header and the body.
- `children`: the body, usually one paragraph.
- `footer`: the action, such as a `Button` with an `href` or a `Link`. A card
  has one primary action.
- To lay several cards out, put them in one `CardGroup`, as in the list state.
- Cards in a card group fill its width, one per row, unless a width or column
  class sets another width. Use column classes, such as `tablet:grid-col-6`,
  to lay cards out in a row.
- A flag or media-right card needs room for its 15rem column beside the text.
  It stacks like a card with media when it is narrower than 30rem, even from a
  40em viewport.
- From a 40em viewport, a flag card whose width comes from its content, such
  as one with `width-auto` or in a shrink-to-fit parent, is 30rem wide, or the
  viewport width if that is less. As a flex or grid item it shrinks to the space
  available and stacks below 30rem. A width or max-width class still sets
  another width.
- From a 40em viewport, a flag card is an unnamed inline-size query container.
  Container queries and `cqi` or `cqw` units written inside it resolve against
  the card.
- Some utilities do not apply: a margin-right utility on a lone button in a
  card footer; side padding, left margin and max-width utilities on a button
  directly in an exdent part; margin-top, margin-bottom and padding-left
  utilities on a card group placed directly in `pathable-prose`; and max-width
  and margin-bottom utilities on a card in that group.

<!-- /package -->

Inside `pathable-dark-background`, a card is a light surface, so its text and links keep the colours they have outside the container, while text and links directly on the dark surface are white and pale.

## Guarantees

The guarantees are the list in the front matter at the top of this page. Each
is the contract of the component.

<!-- accessibility -->

## The consumer owns

<!-- package: styles -->

- Text alternatives and action names. Give an image `alt=""` when the
  heading already names the item, and a real `alt` only when the image adds
  information. Give a card's action text that is unique on the page, for
  example by adding the item's name in a `pathable-sr-only` span after the
  visible label.
- Heading levels that fit the page outline.
- The image files, and the aspect ratios they are cut to. Cards in one row
  look even when their images share one ratio.
- Roles and names for lists of cards: label the `<ul>` with `aria-label` or
  `aria-labelledby`.
- Any action that needs JavaScript, such as a card that opens a dialog. This
  component only styles the markup.
- The destination of the action and how a click is handled.
- Anything else put in a card besides a heading, body text and one
  `pathable-button` action, and its contrast on the card's white container: the
  accessibility claims cover those parts as the examples show them.
- The content of each image, including the contrast of anything it shows.
- The surface around the card. The claims hold on the white page surface the
  examples use and inside `pathable-dark-background`, as the on-dark-background
  example shows, where the card's text and links keep the colours they have
  outside it; any other surface is the application's to check.

<!-- /package -->

<!-- package: react -->

- Accessibility. Give an image `alt=""` when the heading already names the
  item, and a real `alt` only when the image adds information. Give a card's
  action text that is unique on the page, for example by adding the item's
  name in a `pathable-sr-only` span after the visible label.
- Heading levels that fit the page outline.
- The image files, and the aspect ratios they are cut to. Cards in one row
  look even when their images share one ratio.
- Names for lists of cards: pass `aria-label` or `aria-labelledby` to
  `CardGroup`, which renders the `list` role itself.
- Any action that needs JavaScript, such as a card that opens a dialog. This
  component only styles the markup.
- The destination of the action and how a click is handled.

<!-- /package -->
