---
name: Icon list
slug: icon-list
kind: component
implementations:
  styles:
    behaviour: static
    visibility: public
  react:
    behaviour: static
    visibility: public
summary: A list whose items each start with an icon and are followed by a block of text, for short lists where every item has a status or category.
styles-class: pathable-icon-list
variants:
  - axis: size
    default: default
    values:
      - value: default
        description: A 1.5rem icon beside body-size text
        styles: none
        react:
          prop: size
          value: default
      - value: size-lg
        description: A 2.25rem icon beside 1.5rem text
        styles: pathable-icon-list--size-lg
        react:
          prop: size
          value: size-lg
react:
  export: IconList
  props:
    - name: aria-label
      description: The name of the list. Required; the list adds no name of its own.
    - name: items
      description: The items, top first, at least one. Each is `{ icon, content, title?, className?, iconClassName?, contentClassName?, titleClassName? }`; `icon` is the name of a sprite symbol, `content` is the text beside it, and the class names take utilities for the item, the icon wrapper, the content and the title.
    - name: headingLevel
      description: The heading level of every item title, `2` to `6`. Required when any item has a title, and unused when none does; choose the level that fits the page outline.
    - name: sprite
      description: The URL the sprite is served from, passed to every icon. Defaults to the Icon default.
    - name: ref
      description: A ref to the ul element.
accessibility:
  regions:
    - id: default-icon
      fixture: default
      selector: '.pathable-icon-list__item:nth-child(1) .pathable-icon'
    - id: long-words-icon
      fixture: long-words
      selector: '.pathable-icon-list__item:nth-child(1) .pathable-icon'
    - id: rich-icon
      fixture: rich
      selector: '.pathable-icon-list__item:nth-child(1) .pathable-icon'
    - id: size-lg-icon
      fixture: size-lg
      selector: '.pathable-icon-list__item:nth-child(1) .pathable-icon'
  families:
    text-contrast:
      cases: [default, long-words, rich, size-lg]
    non-text-contrast:
      cases: [default, long-words, rich, size-lg]
      regions: [default-icon, long-words-icon, rich-icon, size-lg-icon]
    focus-visible:
      cases: [default, long-words, rich, size-lg]
    keyboard:
      cases: [default, long-words, rich, size-lg]
    name-role-state:
      cases: [default, long-words, rich, size-lg]
    target-size:
      cases: [default, long-words, rich, size-lg]
    reflow:
      cases: [default, long-words, rich, size-lg]
    text-resize:
      cases: [default, long-words, rich, size-lg]
    text-spacing:
      cases: [default, long-words, rich, size-lg]
    forced-colours:
      cases: [default, long-words, rich, size-lg]
      regions: [default-icon, long-words-icon, rich-icon, size-lg-icon]
    reduced-motion:
      cases: [default, long-words, rich, size-lg]
    colour-alone:
      not-applicable: The component shows no state. Each item says what its icon shows in its text, and the icons are hidden from assistive technology.
guarantees:
  - id: list-reset
    claim: The list has no bullets, no margin and no left padding, a body font of 1rem (the sm size, 16 px at a 16 px root) with 1.6 line height, and a maximum width of 72ex.
  - id: item-row
    claim: Each item is a flex row, with 12 px of space above every item except the first.
  - id: content-gap
    claim: The content block has a left padding of 0.4rem (6.4 px at a 16 px root) between it and the icon, and its first and last children have no margin at the top and bottom.
  - id: long-words
    claim: The content block can shrink below its longest word and breaks a word too long for it, so an item never scrolls sideways under enlarged text on a narrow screen.
  - id: icon-box
    claim: A pathable-icon inside pathable-icon-list__icon is a block 1.5rem square.
  - id: title
    claim: The class pathable-icon-list__title sets a heading in the heading typeface at regular weight (400) and the body size with 1.2 line height, no bottom margin, and 8 px above the element that follows it.
  - id: size-lg
    claim: The class pathable-icon-list--size-lg makes the icon 2.25rem square, the content text 1.5rem (the lg size) and the gap between icon and content 0.6rem, and removes the 72ex maximum width.
---

# Icon list

A list whose items each start with an icon and are followed by a block of text, for short lists where every item has a status or category. Put the
class on a `<ul>` of `pathable-icon-list__item` elements. The list adds no
roles: give it a name yourself.

## When to use

- A short checklist where every item has a status icon, such as the documents
  a participant has handed in.
- A set of tips or steps where each point has its own icon and perhaps a
  short title.

Use something else when:

- the items are ordered steps of a process: use `pathable-process-list`;
- the list has no icons: use a plain `<ul>`.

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

Add at most one modifier class from the size axis to `pathable-icon-list`.

<!-- /package -->

<!-- package: react -->

Pass at most one value of the `size` prop; it adds the modifier class.

<!-- /package -->

<!-- variants -->

<!-- package: styles -->

The icon takes the text colour of the list. To colour the icons, set `color`
on `pathable-icon-list__icon`.

<!-- /package -->

<!-- package: react -->

The icon takes the text colour of the list. To colour an icon, put a colour
utility in that item's `iconClassName`.

<!-- /package -->

## Composition

<!-- package: styles -->

- `pathable-icon-list__item`: one item, a flex row. Make it a `<li>`.
- `pathable-icon-list__icon`: holds the icon. Put an `<svg>` with the
  `pathable-icon` class inside it, with `aria-hidden="true"`,
  `focusable="false"` and `role="img"`, and a `<use>` that references a symbol
  of the sprite, as described on the Icon page.
- `pathable-icon-list__content`: the text beside the icon. It can be plain
  text, a `<strong>` lead-in, or a title followed by paragraphs.
- `pathable-icon-list__title`: an optional heading at the top of the content.
- A `<ul>` or `<ol>` inside the content keeps its own markers.
- The content is markup the application writes. The package does not escape
  or sanitise it.
- JavaScript is not part of this component. Nothing here filters, copies or
  toggles items.

<!-- /package -->

<!-- package: react -->

- `IconList` renders the `<ul>` with `role="list"` and one `<li>` per item, in
  order. Each item holds an icon wrapper and a content block.
- `icon` names a symbol of the sprite. The component renders the `<svg>`
  through `Icon`, hidden from assistive technology.
- `content` is the text beside the icon. It can be plain text, a `<strong>`
  lead-in, or paragraphs.
- `title` is an optional heading at the top of the content. When any item has a
  title, `headingLevel` sets the level of every title.
- A `<ul>` or `<ol>` inside the content keeps its own markers.
- The content is markup the application writes. The package does not escape
  or sanitise it.
- Put utilities on the item with `className`, on the icon wrapper with
  `iconClassName`, on the content with `contentClassName` and on the title
  with `titleClassName`. Other `<ul>` attributes and `className` pass
  through, except `role` and `dangerouslySetInnerHTML`, which are not accepted;
  `className` is added after the component classes.
- JavaScript is not part of this component. Nothing here filters, copies or
  toggles items.

<!-- /package -->

Inside `pathable-dark-background`, the text and links of this component are white and pale on the dark surface; on a light surface nested in the container (a card, summary box, table cells, breadcrumb, pagination, alert body, `bg-white` or another light background utility) they keep the colours they have outside it.

## Guarantees

The guarantees are the list in the front matter at the top of this page. Each
is expected behaviour.

<!-- accessibility -->

## The consumer owns

<!-- package: styles -->

- The list's name and role. Give the list a name with `aria-label`, or with
  `aria-labelledby` pointing at a visible heading, and use `role="list"` on the
  `<ul>`. Hide each icon with `aria-hidden="true"`, and say what the icon shows
  in the text: colour or shape is never the only cue.
- The surface. The accessibility claims hold on the white page surface the
  fixtures use. On another background, check the contrast of the text and the
  icons yourself.
- Serving the sprite file, and the URL it is served from.
- The contrast of any colour the application sets on an icon, with `color`
  on `pathable-icon-list__icon` or a utility, or on the text. The claims cover
  the list's own colours, as the examples show them.
- The text of each item and any headings in it, and their level.

<!-- /package -->

<!-- package: react -->

- Accessibility. Give the list a name with `aria-label`, which is required, and
  say in the text what each icon shows: colour or shape is never the only cue.
  The component sets `role="list"` and hides each icon.
- Serving the sprite file, and the URL it is served from.
- The colour contrast of the icons and the text.
- The text of each item and its title, and the heading level: `headingLevel`,
  a level that fits the page outline.

<!-- /package -->
