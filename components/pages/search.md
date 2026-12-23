---
name: Search
slug: search
kind: component
implementations:
  styles:
    behaviour: static
    visibility: public
  react:
    behaviour: static
    visibility: public
summary: A site or section search form that joins a text field and a submit button in one row, in a default, big or small size.
styles-class: pathable-search
accessibility:
  regions:
    - id: small-icon
      fixture: small
      selector: '.pathable-search__submit-icon'
    - id: default-icon
      fixture: default
      selector: '.pathable-search__submit-icon'
      widths: [375]
    - id: small-forced-icon
      fixture: small
      selector: 'button'
      pseudo: before
      hide: image
    - id: default-forced-icon
      fixture: default
      selector: 'button'
      pseudo: before
      hide: image
      widths: [375]
  families:
    text-contrast:
      cases: [big, default, disabled, long-label, small]
    non-text-contrast:
      cases: [big, default, disabled, long-label, small]
      regions: [small-icon, default-icon]
    colour-alone:
      not-applicable: The search shows no state of its own. Its sizes change only dimensions, and the field and button states are those of the input and button pages.
    focus-visible:
      cases: [big, default, disabled, long-label, small]
    keyboard:
      cases: [big, default, disabled, long-label, small]
    name-role-state:
      cases: [big, default, disabled, long-label, small]
    target-size:
      cases: [big, default, disabled, long-label, small]
    reflow:
      cases: [big, default, disabled, long-label, small]
    text-resize:
      cases: [big, default, disabled, long-label, small]
    text-spacing:
      cases: [big, default, disabled, long-label, small]
    forced-colours:
      cases: [big, default, disabled, long-label, small]
      regions: [small-forced-icon, default-forced-icon]
    reduced-motion:
      cases: [big, default, disabled, long-label, small]
react:
  export: Search
  props:
    - name: label
      description: "The text of the visually hidden label that names the field, in the page's language. Required."
    - name: name
      description: "The field's `name`, which the server reads the query by. Required."
    - name: submitText
      description: 'The submit button''s text, in the page''s language. Default "Search". In the small size it is the button''s hidden name.'
    - name: inputId
      description: "The field's ID, used as given. Generated when left out; the label always points at it."
    - name: inputClassName
      description: 'Utility classes for the field, merged after `pathable-input`.'
    - name: inputProps
      description: 'Other native `<input>` attributes. `id`, `type`, `className`, `children` and `dangerouslySetInnerHTML` are owned by the component and refused; `name` and the class go through `name` and `inputClassName`.'
    - name: sprite
      description: "The URL the search icon's sprite is served from, passed to `Icon`."
    - name: ref
      description: 'A ref to the form element.'
variants:
  - axis: size
    default: default
    values:
      - value: big
        description: 'A prominent search; 48 px tall controls from 480 px wide, visible submit text'
        styles: pathable-search--big
        react:
          prop: size
          value: big
      - value: default
        description: 'A search in a page or panel; 32 px tall controls, visible submit text'
        styles: none
        react:
          prop: size
          value: default
      - value: small
        description: 'A compact search for a toolbar or header; an icon-only submit button'
        styles: pathable-search--small
        react:
          prop: size
          value: small
guarantees:
  - id: row-layout
    claim: A pathable-search form that has role="search" lays its children out in one flex row, so the field and the button sit side by side.
  - id: control-height
    claim: By default the field and the submit button are 2rem (32 px at a 16 px root) tall, the field text is 0.93rem, and the submit button has no margin.
  - id: joined-edges
    claim: The search field keeps a 1 px border on all four sides in the pathable-input border colour, with square right corners, and the submit button has square left corners, so the two read as one control.
  - id: submit-width
    claim: Below a viewport width of 480 px the submit button shows only its icon, 3rem (48 px) wide with no padding, and its text stays available to assistive technology; from 480 px the submit text is visible, the icon is hidden and the button is as wide as its content plus 1rem (16 px) of padding on each side.
  - id: touch-target
    claim: At a viewport width of 639.84 px or narrower, or on a coarse pointer, the field and the submit button inside the search are at least 2.75rem (44 px) tall and the button is at least 2.75rem wide.
  - id: big-size
    claim: With the big modifier, from a viewport width of 480 px the field and the submit button are 3rem (48 px) tall, the field text is 1rem (the sm size), the button text is 1.5rem (the lg size) and the button has 2rem (32 px) of padding on each side; below 480 px the big search matches the default.
  - id: small-size
    claim: With the small modifier the submit button shows only its icon at every width, with 0.75rem (12 px) of padding on each side and a width of at least 3rem (48 px).
  - id: scoped-input-rules
    claim: An input of type search outside a pathable-search form keeps the pathable-input look, which is 2.5rem tall with 0.5rem of padding and a 1 px border on all four sides.
---

# Search

A site or section search form that joins a text field and a submit button in
one row, in a default, big or small size. Put the class on a `<form>` that has
`role="search"`, inside a `<section>` that names it. The form works without JavaScript: the browser submits it.

## When to use

- A search box for a whole application or one section of it, such as finding a
  participant, a case note or an appointment.
- A prominent search at the top of a page, in the big size.
- A compact search in a toolbar or a header, in the small size.

Use something else when:

- the field is one of several inputs that narrow a list: use `pathable-form-group`
  with your own fields and a submit button;
- the field has no submit button and filters a list as the user types: use a
  plain `pathable-input` with a label.

A search that opens from a header button, and the script that shows and hides
it, is not part of this component. This page covers the static form only.

## Example

<!-- package: styles -->

Load the stylesheet once in the application; no JavaScript is needed:

```css
@import '@pathableai/styles';
```

<!-- /package -->

<!-- package: react -->

The CSS comes from the root stylesheet `@pathableai/react/styles.css`; no
JavaScript is needed. Wrap it in
your own `<section aria-label>`, as the examples do.

<!-- /package -->

<!-- css-files -->

<!-- example: default -->

## States

Each state is complete markup for one size of the search, one with a longer,
translated submit label, and one with a disabled field. Copy the one closest
to what you need.

<!-- examples -->

## Variants

Add at most one size modifier to `pathable-search`.

<!-- variants -->

## Composition

<!-- package: styles -->

- `<section aria-label>`: the wrapper that names the search region, such as
  "Participant search".
- `pathable-search`: the block, a `<form class="pathable-search" role="search">`
  inside the section. The role makes the form a search landmark.
- Inside the form, in this order: a `<label>` with `pathable-sr-only` whose
  `for` matches the field's `id`, an `<input type="search">` with
  `pathable-input` and a `name`, and a `<button type="submit">` with
  `pathable-button`.
- `pathable-search__submit-text`: the `<span>` in the button that holds the
  visible word "Search" in the default and big sizes. Below 480 px it is
  visually hidden and the icon shows instead. The small size has no submit
  text element; its button holds a visually hidden `pathable-sr-only` span with
  the name.
- `pathable-search__submit-icon`: the `<svg class="pathable-icon">` in the
  button, with `aria-hidden="true"`, that references the sprite with
  `<use href="/assets/img/sprite.svg#search">`.
- The submit text is the visible label and may be longer or translated, as in
  the `long-label` example; the button is as wide as its text from 480 px.
- The search field is a `pathable-input`, so it is at most 30rem wide and
  takes the remaining width of the row.
- Use `type="search"` only inside a `pathable-search`; elsewhere use
  `type="text"` with `inputmode="search"`.
- At a viewport 639.84 px wide or narrower, or on a coarse pointer, the field
  and the button grow to 44 px tall so that they are easy to tap.

<!-- /package -->

<!-- package: react -->

- `<section aria-label>`: the wrapper that names the search region, such as
  "Participant search". You write it around `Search`; the component does not
  render it.
- The component renders the `<form class="pathable-search" role="search">`
  with the size modifier, the hidden label wired to the field's ID (`inputId`
  when you pass it, a generated ID otherwise), the `pathable-input` search
  field and the submit button with its icon.
- The default and big sizes show the submit text in
  `pathable-search__submit-text` before the icon. The small size shows the
  icon, then the text in a hidden `pathable-sr-only` span.
- The submit text is the visible label and may be longer or translated, as in
  the `long-label` example; the button is as wide as its text from 480 px.
- The search field is a `pathable-input`, so it is at most 30rem wide and
  takes the remaining width of the row.
- At a viewport 639.84 px wide or narrower, or on a coarse pointer, the field
  and the button grow to 44 px tall so that they are easy to tap.

<!-- /package -->

Inside `pathable-dark-background`, the text and links of this component are white and pale on the dark surface; on a light surface nested in the container (a card, summary box, table cells, breadcrumb, pagination, alert body, `bg-white` or another light background utility) they keep the colours they have outside it.

## Guarantees

The guarantees are the list in the front matter at the top of this page. The
pixel figures assume a 16 px root font size, and the breakpoints follow the
viewport.

<!-- accessibility -->

## The consumer owns

<!-- package: styles -->

- The landmark name: an `aria-label` on the wrapping `<section>` that says
  what is searched, such as "Participant search", and that differs from any
  other search landmark on the page.
- The field's name: a `<label>` whose `for` matches the field's `id`, hidden
  with `pathable-sr-only`.
- The button's text, in the page's language, and `type="submit"`. In the small
  size, the name goes in a `pathable-sr-only` span.
- The form's `action`, `method` and the field's `name`, and what the
  server does with the query.
- Not using `pathable-search` for filters or for a form with other fields.
- Search results, suggestions and the empty-results message.
- The surface behind the search. The accessibility claims hold on the white
  page surface the examples use; the contrast of the field's border, the
  button and the focus ring against any other surface around the search is the
  application's to check.
- Any disabled state. For a disabled field, search adds only the 2 px border
  on all sides in forced colours, and a white strip along the field's right
  edge that keeps the focused button's ring at 3:1. The `disabled` example
  shows a disabled field with an enabled button. `disabled` on the button
  stops both a click on it and Enter in the field from submitting the form.
  Disabling only the field does not stop the button submitting the form
  without the query, so disable the button too, or stop the submission in the
  application.
  `aria-disabled="true"` only changes how the field or button looks and is
  announced, so the application must stop the search being submitted itself
  and, on the field, stop typing and pasting, as the text-input page describes.
  A disabled or `aria-disabled` field or button is shown by colour alone, as
  the text-input and button pages describe, so the application says in nearby
  visible text why the search is unavailable.
- What the claims do not check: that the landmark name, the label and the
  button text are in the page's language and say what is searched.

<!-- /package -->

<!-- package: react -->

- The landmark name: an `aria-label` on the wrapping `<section>` that says
  what is searched, that differs from any other search landmark on the page,
  and the `lang` attribute when the text is not in the page's language.
- `label` and `submitText`, in the page's language, and `name`, the field's
  form name the server reads.
- The form's `action` and `method`, and what the server does with the query.
- Not using `Search` for filters or for a form with other fields.
- Search results, suggestions and the empty-results message.
- Any disabled state. React `Search` has no way to disable its button, so when
  the field is disabled the application stops the submission itself.

<!-- /package -->
