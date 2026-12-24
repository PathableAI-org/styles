---
name: Collection
slug: collection
kind: component
implementations:
  styles:
    behaviour: static
    visibility: public
  react:
    behaviour: static
    visibility: public
summary: A list of items, each with an optional thumbnail, a heading, a description and a line of metadata, separated by rules.
styles-class: pathable-collection
variants:
  - axis: density
    default: default
    values:
      - value: default
        description: 1rem of margin and padding around each item
        styles: none
        react:
          prop: density
          value: default
      - value: condensed
        description: 0.5rem of margin and padding around each item, for a list of headings
        styles: pathable-collection--condensed
        react:
          prop: density
          value: condensed
accessibility:
  regions:
    - id: condensed-external-icon
      fixture: condensed
      selector: '.pathable-link--external'
      pseudo: after
      hide: image
  families:
    text-contrast:
      cases:
        [
          default,
          condensed,
          thumbnails,
          calendar-date,
          long-words,
          inside-prose,
        ]
    non-text-contrast:
      cases:
        [
          default,
          condensed,
          thumbnails,
          calendar-date,
          long-words,
          inside-prose,
        ]
      regions: [condensed-external-icon]
    colour-alone:
      not-applicable: The list shows no state. Its items, the condensed density, the tags and the calendar date are told apart by their text and layout, and no item has a state that changes.
    focus-visible:
      cases:
        [
          default,
          condensed,
          thumbnails,
          calendar-date,
          long-words,
          inside-prose,
        ]
    keyboard:
      cases:
        [
          default,
          condensed,
          thumbnails,
          calendar-date,
          long-words,
          inside-prose,
        ]
    name-role-state:
      cases:
        [
          default,
          condensed,
          thumbnails,
          calendar-date,
          long-words,
          inside-prose,
        ]
    target-size:
      cases:
        [
          default,
          condensed,
          thumbnails,
          calendar-date,
          long-words,
          inside-prose,
        ]
    reflow:
      cases:
        [
          default,
          condensed,
          thumbnails,
          calendar-date,
          long-words,
          inside-prose,
        ]
    text-resize:
      cases:
        [
          default,
          condensed,
          thumbnails,
          calendar-date,
          long-words,
          inside-prose,
        ]
    text-spacing:
      cases:
        [
          default,
          condensed,
          thumbnails,
          calendar-date,
          long-words,
          inside-prose,
        ]
    forced-colours:
      cases:
        [
          default,
          condensed,
          thumbnails,
          calendar-date,
          long-words,
          inside-prose,
        ]
      regions: [condensed-external-icon]
    reduced-motion:
      cases:
        [
          default,
          condensed,
          thumbnails,
          calendar-date,
          long-words,
          inside-prose,
        ]
react:
  export: Collection
  props:
    - name: items
      description: The items, top first, at least one. Each is `{ heading, description?, meta?, thumbnail?, date?, className?, thumbnailClassName?, dateClassName?, bodyClassName?, headingClassName?, descriptionClassName? }`; a thumbnail is `{ src, alt }` plus native image attributes except `height`, a date is `{ dateTime, month, day }`, and an item takes a thumbnail or a date, not both. `meta` is a list of `{ label, items, className? }`, each item `{ content, tag?, className? }`.
    - name: headingLevel
      description: The heading level of every item heading, `2` to `6`. Required, with no default; choose the level that fits the page outline.
    - name: aria-label
      description: The name of the list. Required unless `aria-labelledby` is given.
    - name: aria-labelledby
      description: The id of a visible heading that names the list. Required unless `aria-label` is given.
    - name: ref
      description: A ref to the ul element.
guarantees:
  - id: item-rule
    claim: Every item, the first included, has a 1px solid top border in the current text colour, a top margin of 1rem and 1rem of padding between the border and the content, and every item but the last has a bottom margin of 1rem; the last item has none.
  - id: no-markers
    claim: The list and its items show no bullets or numbers, and neither the list nor its items have left padding.
  - id: inside-prose
    claim: A list that is a direct child of pathable-prose renders the same as one outside it, with the same list padding and item spacing.
  - id: thumbnail-size
    claim: The thumbnail is 4rem wide below a 40em viewport and 5rem from 40em, has a 1rem right margin and does not shrink.
  - id: body-fills
    claim: The body sits beside the thumbnail, aligned to its top, and takes all the remaining width of the item.
  - id: line-length
    claim: Each item is at most 68ex wide.
  - id: heading-style
    claim: The heading is 1.13rem (the md size) with a line height of 1.4 and no margin, and the metadata list below it has a 0.25em top margin.
  - id: heading-typeface
    claim: The heading is set in the brand heading typeface, Fredoka Regular.
  - id: condensed
    claim: With the condensed modifier, each item has 0.5rem of top and bottom margin and 0.5rem of padding between the border and the content.
  - id: description
    claim: The description has 0.5rem of margin above and below it.
  - id: meta-item
    claim: Each meta item is a block with a 0.25rem top margin and a 0.5rem right margin, in a smaller type size than the description. A meta item that also has the pathable-tag class is drawn as a tag, with the tag's right margin in place of the 0.5rem.
  - id: long-words
    claim: A word too long for the body, in the heading, the description or a meta item including a tag, wraps inside the body, so an item never scrolls sideways under enlarged text on a narrow screen.
  - id: calendar-date
    claim: The calendar date block is the width of the thumbnail with the same 1rem right margin, the month is a bold centred label in white on the primary colour with rounded top corners, and the day is a bold centred number in the primary colour inside a 1px primary border with rounded bottom corners.
---

# Collection

A list of items, each with an optional thumbnail, a heading, a description and
a line of metadata, separated by rules. Put the class on a `<ul>`. It suits
search results, resource lists and news listings, where each entry links to
its own page.

## When to use

- A list of related pages or resources a person scans and picks one from,
  such as guides, training courses or articles.
- Results that each need a title, a sentence of description and details such
  as a date or author.

Use something else when:

- the items are plain text points: use `pathable-list`;
- the items are steps in order: use `pathable-process-list`;
- each item is a boxed panel in a grid: use `pathable-card`.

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

Add at most one modifier class to `pathable-collection`.

<!-- /package -->

<!-- package: react -->

Pass at most one value of the `density` prop; `condensed` adds the modifier
class.

<!-- /package -->

<!-- variants -->

The heading typeface is Fredoka at weight 400 (normal). The rule between items
has no colour of its own: it takes the item's text colour.

## Composition

<!-- package: styles -->

- `pathable-collection__item` goes on each `<li>`. It is a flex row, aligned to
  the top.
- `pathable-collection__img` goes on an optional thumbnail `<img>`, first in
  the item. Its width is set by the class; set no height and let the image's
  own ratio decide it. A fixed height, including a `height` attribute,
  distorts the image below 40em, where the width is 4rem.
- `pathable-collection__body` goes on the element after the thumbnail that
  holds the text. Use it even without a thumbnail.
- `pathable-collection__heading` goes on a heading element at the top of the
  body, usually wrapping a link to the item's page.
- `pathable-collection__description` goes on the `<p>` after the heading. It
  has 0.5rem of margin above and below it.
- `pathable-collection__meta` goes on a `<ul>` of short details after the
  description. The class removes its bullets and indent. Use one list per kind
  of detail, such as one for the author and date and one for topics, and name
  each with `aria-label`.
- `pathable-collection__meta-item` goes on each `<li>` of a meta list. Put the
  `pathable-tag` class on the same `<li>` for a topic, rather than a nested
  `<span>`. A detail may start with a `pathable-icon`.
- `pathable-collection__calendar-date` goes on a `<div>` before the body, in
  place of a thumbnail. It holds a `<time>` with a `datetime`, which holds a
  `pathable-collection__calendar-date-month` and a
  `pathable-collection__calendar-date-day` span.
- A heading link to another website takes `pathable-link--external`, so the
  icon and hidden label say it leaves the application.
- JavaScript is not part of this component: it does not sort, filter or page
  the items.
- The list's text is Nunito at 1rem (the sm size) with a line height of 1.6.

<!-- /package -->

<!-- package: react -->

- `Collection` renders the `<ul>` with `role="list"` and one `<li>` per item,
  in order. Every item has a body that holds the heading, the description and
  the meta lists.
- `heading` is application content, usually a `Link`; for a link to another
  website, give it `destination="external"`. `headingLevel` sets the level of
  every item heading.
- `description` renders in a `<p>` after the heading, and not at all when it
  is empty.
- `thumbnail` renders an `<img>` first in the item. Its width is set by the
  class; the types refuse `height` and the component removes it, because a
  fixed height distorts the image below 40em.
- `date` renders the calendar date block in place of a thumbnail: a `<time>`
  with `dateTime`, holding the `month` and the `day`. An item takes a
  thumbnail or a date, not both.
- `meta` renders one named `<ul>` per list, after the description. Set `tag`
  on a meta item to put `pathable-tag` on the same `<li>`, rather than a nested
  `<span>`. An item's `content` may start with an `Icon`.
- Put utilities on the item with `className`, and on its parts with
  `thumbnailClassName`, `dateClassName`, `bodyClassName`, `headingClassName`
  and `descriptionClassName`, and on a meta list with its `className`. Other
  `<ul>` attributes and `className` pass through, except `role` and
  `dangerouslySetInnerHTML`, which are not accepted; `className` is added after
  the component classes.
- JavaScript is not part of this component: it does not sort, filter or page
  the items.
- The list's text is Nunito at 1rem (the sm size) with a line height of 1.6.

<!-- /package -->

Inside `pathable-dark-background`, the text and links of this component are white and pale on the dark surface; on a light surface nested in the container (a card, summary box, table cells, breadcrumb, pagination, alert body, `bg-white` or another light background utility) they keep the colours they have outside it.

## Guarantees

The guarantees are the list in the front matter at the top of this page.

A list placed directly inside `pathable-prose` renders the same as one
outside it, so the list padding and item spacing do not change there.

The heading is set in the brand heading typeface, Fredoka, at weight 400
(Regular), as the brand rules require.

<!-- accessibility -->

## The consumer owns

<!-- package: styles -->

- Accessibility. Give every thumbnail `alt` text that describes it, or
  `alt=""` when the heading already names the item. Make each heading link's
  text unique within the list, so a list of links is not a list of "Read
  more". Label every metadata list with `aria-label`.
- Roles and names for the list: give the outer `<ul>` `role="list"` and a name,
  with `aria-label` or with `aria-labelledby` pointing at a visible heading.
- Thumbnails of one shape. Give every thumbnail in a list the same width and
  aspect ratio, or none at all, so the items line up.
- The destination. Add `pathable-link--external` to a heading link that leaves
  the application.
- Heading levels that fit the page outline.
- The colour of the rules, by setting the item's text colour or border colour.
- Layout around the collection: its width and the space above and below it.
- The accessibility claims hold on the white page surface, the surface the
  fixtures use. The contrast of the text, the tags, the calendar date, the
  external link icon and the focus outline on any other surface the
  application puts behind the list is the application's, and so is the
  contrast of the text when the application changes the item's text colour,
  for example to colour the rules.
- The claims cover the collection's own rules, on its examples. Whether
  thumbnail alternative text describes the image, whether each heading link's
  text is unique in the list and whether heading levels fit the page outline
  are not checked.

<!-- /package -->

<!-- package: react -->

- Accessibility. Give every thumbnail `alt` text that describes it, or
  `alt=""` when the heading already names the item. Make each heading link's
  text unique within the list, so a list of links is not a list of "Read
  more". Give every meta list a `label`; it is required.
- A name for the list, with `aria-label` or with `aria-labelledby` pointing at
  a visible heading. The component sets `role="list"`.
- Thumbnails of one shape. Give every thumbnail in a list the same width and
  aspect ratio, or none at all, so the items line up. Set no `height`.
- The destination. Pass `destination="external"` to a heading `Link` that
  leaves the application.
- The heading level, with `headingLevel`: a level that fits the page outline.
- The colour of the rules, by setting the item's text colour or border colour.
- Layout around the collection: its width and the space above and below it.

<!-- /package -->
