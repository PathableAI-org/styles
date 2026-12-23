---
name: Button
slug: button
kind: component
implementations:
  styles:
    behaviour: static
    visibility: public
  react:
    behaviour: interactive
    visibility: public
summary: A control that starts an action, such as saving a form or moving to the next step, drawn as a filled or outlined button in one of several colours.
styles-class: pathable-button
variants:
  - axis: style
    default: default
    values:
      - value: default
        description: The main action on a page.
        styles: none
        react:
          prop: variant
          value: default
      - value: secondary
        description: A supporting action in the secondary colour.
        styles: pathable-button--secondary
        react:
          prop: variant
          value: secondary
      - value: accent-cool
        description: A tertiary action in Bright Blue Brooks.
        styles: pathable-button--accent-cool
        react:
          prop: variant
          value: accent-cool
      - value: accent-warm
        description: An attention-drawing action in Lived-In Lime.
        styles: pathable-button--accent-warm
        react:
          prop: variant
          value: accent-warm
      - value: base
        description: A neutral action on the page background colour.
        styles: pathable-button--base
        react:
          prop: variant
          value: base
      - value: outline
        description: 'A quieter action beside a filled one, such as "Cancel".'
        styles: pathable-button--outline
        react:
          prop: variant
          value: outline
      - value: unstyled
        description: An action that reads as a link but must be a button.
        styles: pathable-button--unstyled
        react:
          prop: variant
          value: unstyled
  - axis: size
    default: default
    values:
      - value: default
        description: The standard size.
        styles: none
        react:
          prop: size
          value: default
      - value: big
        description: A larger button for a lone call to action.
        styles: pathable-button--big
        react:
          prop: size
          value: big
  - axis: surface
    default: default
    values:
      - value: default
        description: A button on a light surface.
        styles: none
        react:
          prop: surface
          value: default
      - value: inverse
        description: 'An outline button on a dark surface, with `pathable-button--outline`.'
        styles: pathable-button--inverse
        react:
          prop: surface
          value: inverse
accessibility:
  regions:
    - id: outline-border
      fixture: styles
      selector: '.pathable-button--outline'
      inset: -4
    - id: inverse-border
      fixture: inverse
      selector: '.pathable-button--inverse'
      inset: -4
    - id: toggle-button
      fixture: toggle
      selector: '.pathable-button'
    - id: toggle-pressed-button
      fixture: toggle-pressed
      selector: '.pathable-button'
    - id: toggle-pressed-ring
      fixture: toggle-pressed
      selector: '.pathable-button'
      pseudo: after
  families:
    text-contrast:
      cases:
        [
          big,
          default,
          disabled,
          icon,
          inverse,
          link,
          styles,
          toggle,
          toggle-pressed,
        ]
    non-text-contrast:
      cases:
        [
          big,
          default,
          disabled,
          icon,
          inverse,
          link,
          styles,
          toggle,
          toggle-pressed,
        ]
      regions: [outline-border, inverse-border, toggle-pressed-ring]
    colour-alone:
      cases: [toggle, toggle-pressed]
      cues:
        toggle: No ring inside the edge of the button.
        toggle-pressed: A ring set in from the edge of the button.
      distinct:
        - [toggle-button, toggle-pressed-button]
    focus-visible:
      cases:
        [
          big,
          default,
          disabled,
          icon,
          inverse,
          link,
          styles,
          toggle,
          toggle-pressed,
        ]
    keyboard:
      cases:
        [
          big,
          default,
          disabled,
          icon,
          inverse,
          link,
          styles,
          toggle,
          toggle-pressed,
        ]
    name-role-state:
      cases:
        [
          big,
          default,
          disabled,
          icon,
          inverse,
          link,
          styles,
          toggle,
          toggle-pressed,
        ]
    target-size:
      cases:
        [
          big,
          default,
          disabled,
          icon,
          inverse,
          link,
          styles,
          toggle,
          toggle-pressed,
        ]
    reflow:
      cases:
        [
          big,
          default,
          disabled,
          icon,
          inverse,
          link,
          styles,
          toggle,
          toggle-pressed,
        ]
    text-resize:
      cases:
        [
          big,
          default,
          disabled,
          icon,
          inverse,
          link,
          styles,
          toggle,
          toggle-pressed,
        ]
    text-spacing:
      cases:
        [
          big,
          default,
          disabled,
          icon,
          inverse,
          link,
          styles,
          toggle,
          toggle-pressed,
        ]
    forced-colours:
      cases:
        [
          big,
          default,
          disabled,
          icon,
          inverse,
          link,
          styles,
          toggle,
          toggle-pressed,
        ]
      regions: [outline-border, inverse-border]
      distinct:
        - [toggle-button, toggle-pressed-button]
    reduced-motion:
      cases:
        [
          big,
          default,
          disabled,
          icon,
          inverse,
          link,
          styles,
          toggle,
          toggle-pressed,
        ]
react:
  export: Button
  props:
    - name: children
      description: The label of the button, and an optional icon after it.
    - name: href
      description: 'The destination. With it, Button renders an `<a>` with the same classes; `type`, `disabled`, `name`, `value` and the other button-only attributes are refused.'
    - name: ref
      description: A ref to the button element, or to the anchor element when `href` is given.
    - name: aria-pressed
      description: 'Set it yourself only on a button that is not a toggle, such as each button of a segmented Button group. A toggle button (`defaultPressed` or `pressed`) sets it itself and refuses it.'
    - name: defaultPressed
      description: 'Makes the button a toggle that holds its own state, pressed at first when `true`. Not allowed with `href`.'
    - name: pressed
      description: 'Makes the button a toggle whose state the application holds: whether it is pressed now. Use it instead of `defaultPressed`, with `onPressedChange`. Not allowed with `href`.'
    - name: onPressedChange
      description: 'Called with the new state each time a toggle button is pressed, whether the button or the application holds the state. Not called, and the toggle does not change, when your `onClick` calls `preventDefault()`.'
guarantees:
  - id: box
    claim: A button is an inline flex box with its label centred, 0.75rem of padding above and below and 1.25rem left and right, 0.25rem rounded corners, no border, bold (700) Nunito text at 1rem (the sm size) with a line height of 1, a 0.5rem margin on its right from a viewport width of 30em, no margin below 30em and no margin elsewhere.
  - id: width
    claim: Below a viewport width of 30em (480 px at a 16 px root font size) a button fills the width of its container, and from 30em it is as wide as its content, unless a width class such as width-auto sets another width, which then wins at every viewport width.
  - id: touch-target
    claim: At a viewport width of 39.99em or narrower, and on a device with a coarse pointer at any width, a button is at least 2.75rem (44 px at a 16 px root font size) high.
  - id: default-colour
    claim: 'The default button has the primary action fill and text colours, and darkens to #002845 under the pointer and to #001e33 while pressed, with white text.'
  - id: colours
    claim: Secondary uses the secondary action fill and text colours, accent-cool a Bright Blue Brooks fill with the on-accent text colour, accent-warm a Lived-In Lime fill with PathAble Blue text, and base the page background fill with the body text colour.
  - id: outline
    claim: An outline button has a transparent background, so the surface behind it shows through, a 2 px border drawn inside its edge and text in the body text colour, and the border and text darken on hover and while pressed.
  - id: inverse
    claim: 'The inverse modifier, used with the outline modifier, changes the border and text to #eef0f4 so the button is drawn on a dark surface.'
  - id: big
    claim: A big button has 1rem of padding above and below, 1.5rem left and right and text at 1.5rem (the lg size).
  - id: unstyled
    claim: An unstyled button has no padding, border, margin or fill, and its text is underlined, left aligned, not bold and in the link colour.
  - id: disabled
    claim: 'A button with the disabled attribute or aria-disabled="true" has a #c9c9c9 fill, shows a not-allowed cursor and does not change on hover or while pressed, and a disabled outline button keeps a transparent background with a grey #c9c9c9 border and grey text.'
  - id: focus-ring
    claim: A focused enabled button has a 2 px solid outline in the focus ring colour of the surface it sits on, 0.25rem (4 px at a 16 px root font size) outside the button.
  - id: link
    claim: A link with the button class looks the same as a button, with no underline, and its text stays the button's text colour after the link has been visited.
  - id: icon-gap
    claim: An icon inside a button sits 0.5rem from the label, and the pair stays centred.
  - id: pressed
    claim: 'A button with aria-pressed="true" is drawn in the colours of its variant''s pressed (:active) state with a 2 px ring in its text colour set 2 px in from its edge, the pressed fill showing between them and the ring''s corners rounded like the button''s (2 px in from the border of an outline button; just outside the text of an unstyled button), and in forced colours with a 2 px border and a 2 px ring inside it in the system highlight colour (the outside ring alone on an unstyled button), unless it is disabled or in a segmented Button group.'
  - id: icon-no-shrink
    claim: A pathable-icon inside a button keeps its 1em size however long the label is.
---

# Button

A control that starts an action, such as saving a form or moving to the next
step, drawn as a filled or outlined button in one of several colours. Put
`pathable-button` on a `<button>` or on an `<a>` that looks like one, and add
the modifiers below for colour and size. The class adds no role, no
accessible name and no behaviour of its own. A toggle button, which stays
pressed until it is pressed again, is available in `@pathableai/react` only for
now.

## When to use

- A single action the person takes on the current page: "Save plan", "Submit
  intake", "Schedule appointment".
- A link that goes to another page but is the main action there, drawn as a
  button.
- A primary action and, beside it, a quieter one: the default button and an
  outline button.

Use something else when:

<!-- package: styles -->

- the action is a plain link inside a sentence or a list: use a link;
- a set of related buttons needs a shared row that stacks on a phone: put them in
  a `pathable-button-group`;
- the control chooses between values or sets a setting in a form: use a form
  control such as a checkbox or radio.

<!-- /package -->

<!-- package: react -->

- the action is a plain link inside a sentence or a list: use a link;
- a set of related buttons needs a shared row that stacks on a phone: put them
  in a `ButtonGroup`;
- the control chooses between values or sets a setting in a form: use a form
  control such as a checkbox or radio. For an action that is either on or off,
  such as "Mute notifications", make the Button a toggle with `defaultPressed`
  or `pressed`.

<!-- /package -->

## Example

<!-- package: styles -->

Load the stylesheet once in the application; no JavaScript is needed:

```css
@import '@pathableai/styles';
```

<!-- /package -->

<!-- package: react -->

The CSS comes from the root stylesheet `@pathableai/react/styles.css`; import
the component and render it.

<!-- /package -->

<!-- css-files -->

<!-- example: default -->

## Variants

<!-- package: styles -->

The modifiers are independent of each other, apart from the ones noted below.
Use `pathable-button` on every button and add at most one modifier from the
style axis.

<!-- /package -->

<!-- package: react -->

The modifiers are independent of each other, apart from the ones noted below.
Set at most one value on each of `variant`, `size` and `surface`.
`surface="inverse"` needs `variant="outline"`, which the types enforce.

<!-- /package -->

<!-- variants -->

- Default: PathAble Blue, #00365c, with white, #ffffff, text.
- Secondary: Intelligent Jade, #1cae96, with #001a33 text.
- Accent-cool: Bright Blue Brooks, #4899e8, with #001a33 text.
- Accent-warm: Lived-In Lime, #d3ff66, with PathAble Blue, #00365c, text.
- Base: Shilling Silver, #dde2e8, with PathAble Blue, #00365c, text.
- Outline: PathAble Blue, #00365c, for the text and the border.
- Unstyled: Tech Teal, #015a76, for the text.
- Focus ring: Bright Blue Brooks, #4899e8, or the focus ring colour of the
  background it sits on, for a background that sets one (see
  [Color utilities](utilities-color.md#backgrounds-that-set-the-focus-ring)).

The colour names and hex values are on [tokens-color.md](tokens-color.md). The
pixel figures on this page assume a 16 px root font size.

## States

<!-- examples -->

## Composition

<!-- package: styles -->

- Put the class on a `<button>` for an action, and on an `<a href>` only when
  the control goes to another page. A link has no `type`, no `disabled` and no
  Space-key activation of its own: Enter follows the link and Space scrolls the
  page. Keyboard behaviour that a browser gives a `<button>` is not part of
  this component.
- Put the label in the element. An icon goes after the label in a
  `pathable-icon` `<svg>`, hidden from assistive technology; the button puts
  0.5rem between them and centres the pair.
- The touch-target height and the width classes are set on `pathable-button`.
- From 30em each button has a 0.5rem margin on its right. Two buttons side by
  side are 0.5rem apart with no other markup; the last button in a row leaves
  0.5rem beyond it. Below 30em a button has no margin: a full-width button
  fills its row, and two buttons a width class puts side by side touch. Use a
  `pathable-button-group` to lay several buttons out, so the row stacks on a
  phone and wraps when it runs out of room.
- Set the width with a width class, such as `width-full` or
  `width-auto`. It beats the full-width rule that applies below 30em.
- An inverse outline button needs a dark surface behind it, such as
  `bg-primary`; its colours are chosen for that backing.
- Where a button starts slow work, the application shows progress.

<!-- /package -->

<!-- package: react -->

- Button renders a `<button>` for an action. Pass `href` only when the control
  goes to another page; Button then renders an `<a>`. A link has no `type`, no
  `disabled` and no Space-key activation of its own, and the types refuse them
  with `href`: Enter follows the link and Space scrolls the page. Keyboard
  behaviour that a browser gives a `<button>` is not part of this component.
- Put the label in `children`. An icon goes after the label as the public
  `Icon`, which hides itself from assistive technology; the button puts 0.5rem
  between them and centres the pair.
- The touch-target height and the width classes are set on `pathable-button`.
- From 30em each button has a 0.5rem margin on its right. Two buttons side by
  side are 0.5rem apart with no other markup; the last button in a row leaves
  0.5rem beyond it. Below 30em a button has no margin: a full-width button
  fills its row, and two buttons a width class puts side by side touch. Use a
  `ButtonGroup` to lay several buttons out, so the row stacks on a phone and
  wraps when it runs out of room.
- Set the width with a width class in `className`, such as `width-full` or
  `width-auto`. It beats the full-width rule that applies below 30em.
- An inverse outline button needs a dark surface behind it, such as
  `bg-primary`; its colours are chosen for that backing.
- Where a button starts slow work, the application shows progress.
- A toggle button renders `aria-pressed`. Keep its label the same in both
  states, and give it `type="button"`.
- Client code is only in the toggle's internal client part, which Button
  renders only when `defaultPressed` or `pressed` is set. Without them Button
  is a server component with no client code. Before hydration the toggle
  renders its initial `aria-pressed`, so it reads correctly without
  JavaScript, and it turns on and off once hydrated. A controlled toggle
  (`pressed` with `onPressedChange`) needs a client component to hold the
  state.

<!-- /package -->

Inside `pathable-dark-background`, an outline or unstyled button (use `pathable-button--inverse` on the dark surface) keeps its own dark colour, so put it on a light surface (a `bg-white` block or a card) inside the dark container; there it keeps the colours it has outside the container, and the rest of the component's text and links are white and pale on the dark surface.

## Guarantees

The guarantees are the list in the front matter at the top of this page.

<!-- behaviour -->

<!-- accessibility -->

## The consumer owns

<!-- package: styles -->

- The element and the label. Choose `<button>` for an action and `<a>` for a
  destination, and write a label that says what happens: "Submit intake", not
  "Submit".
- The type. Give every button that does not submit a form `type="button"`; a
  button with no type inside a form submits it.
- Unique accessible names. When a label repeats in a list, add context in a
  `pathable-sr-only` span, such as `View<span class="pathable-sr-only">
Intake assessment</span>`. Do not replace the visible label with `aria-label`.
- Disabling. `disabled` removes a button from the tab order, and
  `aria-disabled="true"` keeps it focusable but only changes how it looks: the
  application has to stop the action itself.
- Icons. Hide an icon next to a label with `aria-hidden="true"` and
  `focusable="false"`. A button that has only an icon needs an accessible name.
- Colour is not the only cue. An action that deletes or cannot be undone needs
  words that say so.
- The dark surface behind an inverse button, and a focus ring that shows on it.
- The pressed state. Set `aria-pressed` on a toggle button and change it when
  the button is pressed, and keep the label the same. The button shows the
  state with a ring as well as a darker colour, and with a highlight border in
  forced colours.
- Why an action is unavailable. A disabled or `aria-disabled` button is shown
  by its grey fill alone, so the application says in text why the action is
  unavailable.
- The accessibility claims hold on the white page surface the fixtures use, and
  on the inverse button's `bg-primary` surface in its example. The contrast of
  the text, the border and the focus ring on any other surface the application
  puts behind a button is the application's.
- Room for the focus ring. The ring is drawn 0.25rem outside the button, so a
  stacked or wrapped neighbour that touches it covers part of the ring. The
  claims hold on examples that lay several buttons out in a
  `pathable-button-group`, which leaves that room; buttons laid out another way
  need the same space between them.
- The claims cover the button's own rules, on its examples. Whether the
  application's own behaviour is accessible is not checked.

<!-- /package -->

<!-- package: react -->

- The element and the label. Omit `href` for an action and pass it for a
  destination, and write a label that says what happens: "Submit intake", not
  "Submit".
- The type. Give every button that does not submit a form `type="button"`; a
  button with no type inside a form submits it.
- Unique accessible names. When a label repeats in a list, put the context in
  the visible label, such as "View intake assessment". Do not replace the
  visible label with `aria-label`.
- Disabling. `disabled` removes a button from the tab order, and
  `aria-disabled="true"` keeps it focusable but only changes how it looks: the
  application has to stop the action itself.
- Icons. An `Icon` without a label is hidden from assistive technology. A
  Button that has only an icon needs an accessible name.
- Colour is not the only cue. An action that deletes or cannot be undone needs
  words that say so.
- The dark surface behind an inverse button, and a focus ring that shows on it.
- A toggle's label. Keep it the same in both states: the button shows the
  pressed state with a ring as well as a darker colour, and with a highlight
  border in forced colours.
- Stopping a toggle. When your own `onClick` calls `preventDefault()`, the
  toggle does not change and `onPressedChange` is not called.

<!-- /package -->
