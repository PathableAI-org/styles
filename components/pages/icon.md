---
name: Icon
slug: icon
kind: component
implementations:
  styles:
    behaviour: static
    visibility: public
  react:
    behaviour: static
    visibility: public
summary: An inline SVG icon that references a named icon in the PathAble sprite, sized to the current font size and painted in the current text colour.
styles-class: pathable-icon
variants:
  - axis: size
    default: default
    values:
      - value: default
        description: 1em square, the font size around it
        styles: none
        react:
          prop: size
          value: default
      - value: size-3
        description: 24 px square
        styles: pathable-icon--size-3
        react:
          prop: size
          value: size-3
      - value: size-4
        description: 32 px square
        styles: pathable-icon--size-4
        react:
          prop: size
          value: size-4
      - value: size-5
        description: 40 px square
        styles: pathable-icon--size-5
        react:
          prop: size
          value: size-5
      - value: size-6
        description: 48 px square
        styles: pathable-icon--size-6
        react:
          prop: size
          value: size-6
      - value: size-7
        description: 56 px square
        styles: pathable-icon--size-7
        react:
          prop: size
          value: size-7
      - value: size-8
        description: 64 px square
        styles: pathable-icon--size-8
        react:
          prop: size
          value: size-8
      - value: size-9
        description: 72 px square
        styles: pathable-icon--size-9
        react:
          prop: size
          value: size-9
react:
  export: Icon
  props:
    - name: name
      description: The name of the sprite symbol, the part of the reference after the hash.
    - name: sprite
      description: The URL the sprite is served from; /assets/img/sprite.svg when omitted. The application serves the file.
    - name: label
      description: The accessible name of an icon that carries meaning on its own. Leave it out for a decorative icon.
    - name: id
      description: The SVG's ID; none when omitted. The title's ID derives from it.
    - name: ref
      description: A ref to the SVG element.
accessibility:
  regions:
    - id: default-icon
      fixture: default
      selector: '.pathable-icon'
    - id: labelled-icon
      fixture: labelled
      selector: '.pathable-icon'
    - id: size-3-icon
      fixture: sizes
      selector: 'p:nth-child(1) > .pathable-icon'
    - id: size-4-icon
      fixture: sizes
      selector: 'p:nth-child(2) > .pathable-icon'
    - id: size-5-icon
      fixture: sizes
      selector: 'p:nth-child(3) > .pathable-icon'
    - id: size-6-icon
      fixture: sizes
      selector: 'p:nth-child(4) > .pathable-icon'
    - id: size-7-icon
      fixture: sizes
      selector: 'p:nth-child(5) > .pathable-icon'
    - id: size-8-icon
      fixture: sizes
      selector: 'p:nth-child(6) > .pathable-icon'
    - id: size-9-icon
      fixture: sizes
      selector: 'p:nth-child(7) > .pathable-icon'
  families:
    text-contrast:
      cases: [default, labelled, sizes]
    non-text-contrast:
      cases: [default, labelled, sizes]
      regions:
        [
          default-icon,
          labelled-icon,
          size-3-icon,
          size-4-icon,
          size-5-icon,
          size-6-icon,
          size-7-icon,
          size-8-icon,
          size-9-icon,
        ]
    colour-alone:
      not-applicable: The component shows no state.
    focus-visible:
      cases: [default, labelled, sizes]
    keyboard:
      cases: [default, labelled, sizes]
    name-role-state:
      cases: [default, labelled, sizes]
    target-size:
      cases: [default, labelled, sizes]
    reflow:
      cases: [default, labelled, sizes]
    text-resize:
      cases: [default, labelled, sizes]
    text-spacing:
      cases: [default, labelled, sizes]
    forced-colours:
      cases: [default, labelled, sizes]
      regions:
        [
          default-icon,
          labelled-icon,
          size-3-icon,
          size-4-icon,
          size-5-icon,
          size-6-icon,
          size-7-icon,
          size-8-icon,
          size-9-icon,
        ]
    reduced-motion:
      cases: [default, labelled, sizes]
guarantees:
  - id: em-size
    claim: The icon is 1em square, the font size of the icon element, whatever width and height attributes the SVG carries.
  - id: current-colour
    claim: The SVG's fill is the current text colour, so every shape in the referenced sprite symbol paints in that colour, and a fill attribute on the svg element itself is overridden.
  - id: baseline
    claim: The icon is an inline block with no vertical alignment of its own, so its bottom edge sits on the baseline of the text around it.
  - id: relative
    claim: The icon is relatively positioned with no offset, so a top or left value nudges it without moving the text around it.
  - id: size-modifiers
    claim: The classes pathable-icon--size-3 to pathable-icon--size-9 make the icon a square of 24, 32, 40, 48, 56, 64 and 72 px, whatever the font size around it.
---

# Icon

An inline SVG icon that references a named icon in the PathAble sprite, sized
to the current font size and painted in the current text colour. Put the class
on an `<svg>` that holds a `<use>` pointing at a symbol of the sprite. It is
not interactive: the class adds no role, no tab stop and no accessible name.

## When to use

- A small icon inside a line of text, a link, a button label or a list item,
  where it should grow and shrink with the text.

Use something else when:

- the icon is itself a control: use a `<button>` with an accessible name and
  put the icon inside it.

## Example

<!-- package: styles -->

Load the stylesheet once in the application; no JavaScript is needed:

```css
@import '@pathableai/styles';
```

<!-- /package -->

<!-- css-files -->

<!-- example: default -->

## States

Each state is complete markup for one use of the icon. Copy the one closest to
what you need.

<!-- examples -->

## Variants

The default icon is 1em square. Change its size with `font-size` on the icon
or its parent, and its colour with `color`. The size modifiers are for an icon
that should keep a fixed size whatever the text around it does.

<!-- variants -->

The size comes from the font size and the colour from the text colour where
the icon sits.

## The sprite

The icons are the named symbols of the PathAble sprite, the package's asset
`@pathableai/styles/img/sprite.svg` (the file `img/sprite.svg` in the
package). An icon is the symbol's name after
the `#` in the `<use>` reference, such as `#check_circle`, `#schedule`,
`#warning` or `#navigate_next`. The sprite is a file that the application
serves, and the `href` is the URL it is served from, such as
`/assets/img/sprite.svg`.

<!-- package: styles -->

A decorative icon, beside text that says the same thing, is hidden from
assistive technology:

```svg
<svg class="pathable-icon" aria-hidden="true" focusable="false" role="img">
  <use href="/assets/img/sprite.svg#check_circle"></use>
</svg>
```

An icon that carries meaning on its own has a `<title>` and is named by
`aria-labelledby`:

```svg
<svg
  class="pathable-icon"
  focusable="false"
  role="img"
  aria-labelledby="overdue-icon-title"
>
  <title id="overdue-icon-title">Overdue</title>
  <use href="/assets/img/sprite.svg#warning"></use>
</svg>
```

<!-- /package -->

<!-- package: react -->

Pass the symbol's name as `name`, such as `check_circle`, and the URL the
sprite is served from as `sprite`. `sprite` defaults to
`/assets/img/sprite.svg`. The application still serves the file.

```jsx
<>
  <Icon name="check_circle" />
  <Icon name="warning" label="Overdue" sprite="/static/sprite.svg" />
</>
```

Without a `label`, the icon is decorative and hidden from assistive
technology. With a `label`, Icon adds a `<title>` with that text and names the
SVG with `aria-labelledby`.

<!-- /package -->

## Composition

- Put the class on the `<svg>` itself, with one `<use>` inside it that
  references a symbol of the sprite. Leave out width and height attributes
  and the `viewBox`: the class sets the size.
- The icon adds no space around itself. Next to text, put a space or a gap
  between them.
- Sitting on the baseline, the icon rises slightly above the centre of
  lowercase text. To centre it on a line, place it in a flex row with
  `flex-align-center`.

Inside `pathable-dark-background`, the text and links of this component are white and pale on the dark surface; on a light surface nested in the container (a card, summary box, table cells, breadcrumb, pagination, alert body, `bg-white` or another light background utility) they keep the colours they have outside it.

## Guarantees

The guarantees are the list in the front matter at the top of this page. Each
is expected behaviour.

The size guarantee is about the icon's box, not the drawing inside it: artwork
that does not fill its own view box looks smaller.

<!-- accessibility -->

## The consumer owns

<!-- package: styles -->

- Accessibility. For a decorative icon beside text that says the same thing,
  set `aria-hidden="true"` and `focusable="false"`. For an icon that carries
  meaning on its own, give the SVG `role="img"`, a `<title>` with an `id`, and
  `aria-labelledby` pointing at that `id`.
- The colour contrast of the icon against its background, which is that of
  the text colour it inherits. The accessibility claims hold for black text
  on the white page surface the examples use; the icon's contrast in any
  other text colour or on any other surface is the application's to check.
- Serving the sprite file, and the URL it is served from.
- Layout around the icon: spacing and alignment with text.
- The claims cover the icon's own rules, on its examples, which draw the
  sprite symbols `schedule`, `warning`, `event`, `check_circle`, `info`,
  `cancel` and `error`. Other symbols or another sprite are not checked, nor
  is whether the text beside a decorative icon says the same thing, or
  whether a title states an icon's meaning.

<!-- /package -->

<!-- package: react -->

- Accessibility. Pass `label` for an icon that carries meaning on its own, and
  leave it out for a decorative icon beside text that says the same thing.
  Icon owns `aria-hidden`, `aria-label`, `focusable`, `role`, the `<title>`
  and `aria-labelledby`; do not pass them.
- The colour contrast of the icon against its background, which is that of
  the text colour it inherits.
- Serving the sprite file, and the URL it is served from.
- Layout around the icon: spacing and alignment with text.

<!-- /package -->
