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

- Show the pointer cursor on the label of a native checkbox or radio, which
  the browser shows with the default arrow, so the whole label reads as the
  click target.
- Show the not-allowed cursor on the label of a control that is natively
  `disabled`.
- Show the wait cursor over a region that is busy, such as one marked
  `aria-busy="true"` while a request runs.
- Show the move cursor on a drag handle, only where the application also makes
  the drag operable from the keyboard.

Use something else when:

- the element is a link, a button or a form control: the browser already shows
  the right cursor, so no class is needed. A `pathable-button` already shows
  the pointer, and the not-allowed cursor when it is `disabled`;
- you want to make an element operable: a label is not a control, and a cursor
  class does not give it a role, keyboard handling or focus;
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
  handling and focus that make it one. A drag handle that uses `cursor-move`
  needs a keyboard alternative, such as buttons that move the item up and down;
  this page has no example because the drag behaviour is the application's.
- Disabling the control. `cursor-not-allowed` only draws a cursor; set
  `disabled` on the control so it cannot be used, and say in visible text why
  it is unavailable.
- Busy state. `cursor-wait` only draws a cursor; set `aria-busy="true"` on the
  region and show the status in text outside the busy region, for example a
  following `<p role="status">`, because assistive technology may hold back
  content inside an `aria-busy="true"` element.
