/**
 * The step registry: the one place that declares the step vocabulary a
 * behaviour specification may use. Each entry gives a step's pattern, as a
 * Cucumber expression over the parameter types below, its kind (`given`
 * names an example, `action` changes the page, `assertion` only observes it)
 * and its meaning, in one or two sentences that a person approves. `definitions.mjs` holds each step's
 * implementing definition, keyed by the same pattern; `checkRegistry` in
 * `check.mjs` fails when the two disagree.
 *
 * A person approves every new or changed entry (see README.md).
 */

/**
 * The custom parameter types the patterns use, besides Cucumber's built-in
 * `{string}`. Each `regexp` matches the text the step holds, without quotes
 * for `example`.
 */
export const parameterTypes = [
  {
    name: 'example',
    // A double-quoted example name, captured without its quotes.
    regexp: /"([^"]+)"/,
    meaning: 'The name of an example, which each conformance target renders.',
  },
  {
    name: 'key',
    regexp:
      /Enter|Space|Shift\+Tab|Tab|Escape|ArrowUp|ArrowDown|ArrowLeft|ArrowRight|Home|End/,
    meaning:
      'A key on the keyboard: Enter, Space, Escape, Tab, Tab with Shift held (Shift+Tab), an arrow key (ArrowUp, ArrowDown, ArrowLeft, ArrowRight), Home or End.',
  },
  {
    name: 'container',
    regexp: /dialog|navigation|group|grid/,
    meaning:
      'The ARIA role of a container that holds focus: dialog, navigation, group or grid.',
  },
  {
    name: 'politeness',
    regexp: /polite|assertive|off/,
    meaning: 'The politeness of a live region: polite, assertive or off.',
  },
]

/** The step vocabulary, in the order the documentation lists it. */
export const registry = [
  {
    pattern: 'the {example} example',
    kind: 'given',
    meaning:
      'The page shows the named example, as the conformance target under test renders it. Nothing is focused.',
  },
  {
    pattern: 'I press the {string} button',
    kind: 'action',
    meaning:
      'The user presses the button whose accessible name is exactly the given text with a pointer.',
  },
  {
    pattern: 'I press {key} on the {string} button',
    kind: 'action',
    meaning:
      'The user moves focus to the button whose accessible name is exactly the given text, then presses the key.',
  },
  {
    pattern: 'I press {key}',
    kind: 'action',
    meaning: 'The user presses the key, wherever focus is.',
  },
  {
    pattern: 'focus is on the {string} button',
    kind: 'assertion',
    meaning:
      'The focused element is the button whose accessible name is exactly the given text.',
  },
  {
    pattern: 'focus is inside the {string} {container}',
    kind: 'assertion',
    meaning:
      'The focused element is the one element with the given role (dialog, navigation, group or grid) whose accessible name is exactly the given text, or is inside it.',
  },
  {
    pattern: 'the {string} {container} has one tab stop',
    kind: 'assertion',
    meaning:
      'Exactly one element inside the one element with the given role whose accessible name is exactly the given text is tabbable: rendered, not disabled and focusable with a tab index of 0 or more. The container itself does not count.',
  },
  {
    pattern: 'the tab stop of the {string} {container} is the {string} button',
    kind: 'assertion',
    meaning:
      'The one element with the given role and exactly the given accessible name has exactly one tabbable element inside it, as in `has one tab stop`, and it is the one button inside that element whose accessible name is exactly the given text.',
  },
  {
    pattern: 'the {string} button is pressed',
    kind: 'assertion',
    meaning:
      'The button whose accessible name is exactly the given text has aria-pressed="true".',
  },
  {
    pattern: 'the {string} button is not pressed',
    kind: 'assertion',
    meaning:
      'The button whose accessible name is exactly the given text has aria-pressed="false".',
  },
  {
    pattern: 'every toggle button is pressed or not pressed',
    kind: 'assertion',
    meaning:
      'Every button with an aria-pressed attribute has aria-pressed="true" or aria-pressed="false".',
  },
  {
    pattern: 'the {string} live region says {string}',
    kind: 'assertion',
    meaning:
      'Among live regions not hidden from the accessibility tree, the one whose accessible name is exactly the first text has text content exactly the second text, after collapsing runs of whitespace to one space and trimming. A live region is an element with the role status, alert, log, marquee or timer, explicit or implicit. An element is hidden by the hidden attribute, aria-hidden="true" on it or an ancestor, display: none or visibility: hidden; when only a hidden region has the name, the step fails as hidden.',
  },
  {
    pattern: 'the {string} live region is empty',
    kind: 'assertion',
    meaning:
      'Among live regions not hidden from the accessibility tree, the one whose accessible name is exactly the given text has no text content, after collapsing runs of whitespace to one space and trimming. A live region is an element with the role status, alert, log, marquee or timer, explicit or implicit. An element is hidden by the hidden attribute, aria-hidden="true" on it or an ancestor, display: none or visibility: hidden; when only a hidden region has the name, the step fails as hidden.',
  },
  {
    pattern: 'the {string} live region is {politeness}',
    kind: 'assertion',
    meaning:
      'Among live regions not hidden from the accessibility tree, the one whose accessible name is exactly the given text has the given politeness: its aria-live value when it has that attribute, and otherwise assertive for the role alert, polite for status and log, and off for marquee and timer. A live region is an element with one of those roles, explicit or implicit. An element is hidden by the hidden attribute, aria-hidden="true" on it or an ancestor, display: none or visibility: hidden; when only a hidden region has the name, the step fails as hidden.',
  },
  {
    pattern: 'the {string} panel is expanded',
    kind: 'assertion',
    meaning:
      'The button whose accessible name is exactly the given text has aria-expanded="true". That button names the panel it controls.',
  },
  {
    pattern: 'the {string} panel is collapsed',
    kind: 'assertion',
    meaning:
      'The button whose accessible name is exactly the given text has aria-expanded="false".',
  },
  {
    pattern: 'the {string} panel is visible',
    kind: 'assertion',
    meaning:
      'The element that the button with exactly the given accessible name names in aria-controls is visible.',
  },
  {
    pattern: 'the {string} panel is hidden',
    kind: 'assertion',
    meaning:
      'The element that the button with exactly the given accessible name names in aria-controls is not visible.',
  },
  {
    pattern: 'every panel is visible exactly when its button is expanded',
    kind: 'assertion',
    meaning:
      'For every button with an aria-expanded attribute, the element it names in aria-controls is visible when aria-expanded is "true" and not visible otherwise.',
  },
  {
    pattern: 'every button names an existing panel',
    kind: 'assertion',
    meaning:
      'Every button with an aria-expanded attribute names exactly one id in aria-controls, and exactly one element on the page has that id.',
  },
  {
    pattern: 'every panel has hidden exactly when its button is collapsed',
    kind: 'assertion',
    meaning:
      'For every button with an aria-expanded attribute, the element it names in aria-controls has the hidden attribute when aria-expanded is not "true", and does not have it when aria-expanded is "true".',
  },
  {
    pattern: 'at most one panel is expanded',
    kind: 'assertion',
    meaning: 'At most one button on the page has aria-expanded="true".',
  },
  {
    pattern: 'focus is not lost',
    kind: 'assertion',
    meaning:
      'If an element other than the body had focus just before the last action acted, an element other than the body still has focus, unless that action pressed Tab on the last tabbable element of the page or Shift+Tab on the first, which leaves the page. Tabbable elements are those, in document order, that are rendered, not disabled and focusable with a tab index of 0 or more. An action that presses a key on a named button acts when it presses the key, after it has moved focus to that button, so that button counts as the element that had focus. Before any action it holds.',
  },
]
