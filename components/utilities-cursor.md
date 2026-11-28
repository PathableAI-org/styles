---
name: Cursor
slug: utilities-cursor
kind: utility
summary: Utility classes that set the mouse cursor shown over an element.
uswds: https://designsystem.digital.gov/utilities/cursor/
classes:
  - cursor-<value>
guarantees:
  - id: values
    claim: cursor-auto sets cursor to auto, cursor-default to default, cursor-move to move, cursor-not-allowed to not-allowed, cursor-pointer to pointer and cursor-wait to wait.
  - id: no-other-values
    claim: The stylesheet has no cursor-help, cursor-text or cursor-grab class.
  - id: no-variants
    claim: 'The stylesheet has no mobile-lg:, tablet:, desktop:, hover:, focus:, active: or visited: variant of any cursor class.'
---

# Cursor

Utility classes that set the mouse cursor shown over an element. The class
names are unprefixed: `cursor-pointer`, `cursor-not-allowed` and the four
others on this page.

## When to use

- Show the pointer cursor on a custom control that people can press and that
  the browser does not already treat as clickable.
- Show the not-allowed cursor on a control that is disabled.
- Show the wait cursor over content that is still loading.

Use something else when:

- the element is a link, a button or a form control: the browser already shows
  the right cursor, so no class is needed;
- the cursor is the only sign of a state or an action: the cursor appears only
  for people who use a mouse, so say the state in text or in an attribute such
  as `disabled`.

## Example

Load the stylesheet once in the application; no JavaScript is needed:

```css
@import '@pathableai/styles';
```

<!-- example: pointer -->

## Classes

| Class pattern    | Property | Values                                                      |
| ---------------- | -------- | ----------------------------------------------------------- |
| `cursor-<value>` | `cursor` | `auto`, `default`, `move`, `not-allowed`, `pointer`, `wait` |

## Variants

- **Responsive.** None. `cursor-*` is output without `mobile-lg:`, `tablet:` or
  `desktop:` variants.
- **State.** None. No `hover:`, `focus:`, `active:` or `visited:` variants.

## States

Each state is complete markup for one use of the utilities. Copy the one
closest to what you need.

<!-- examples -->

## Guarantees

The guarantees are the list in the front matter at the top of this page. Each
states the CSS a class compiles to at PathAble defaults.

## The consumer owns

- A cursor never carries meaning alone. Touch and keyboard users never see it,
  so state what a control does and whether it is disabled in its text and its
  attributes.
- Behaviour. `cursor-pointer` or `cursor-move` does not make an element
  operable: a control still needs a native element or the roles, keyboard
  handling and focus that make it one.
- Disabling the control. `cursor-not-allowed` only draws a cursor; set
  `disabled` on the control so it cannot be used.
