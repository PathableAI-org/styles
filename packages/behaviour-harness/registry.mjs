/**
 * The step registry: the one place that declares the step vocabulary a
 * behaviour specification may use. Each entry gives a step's pattern, as a
 * Cucumber expression over the parameter types below, and its meaning, in one
 * or two sentences that a person approves. `definitions.mjs` holds each step's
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
    regexp: /Enter|Space|Shift\+Tab|Tab/,
    meaning:
      'A key on the keyboard: Enter, Space, Tab, or Tab with Shift held (Shift+Tab).',
  },
]

/** The step vocabulary, in the order the documentation lists it. */
export const registry = [
  {
    pattern: 'the {example} example',
    meaning:
      'The page shows the named example, as the conformance target under test renders it. Nothing is focused.',
  },
  {
    pattern: 'I press the {string} button',
    meaning:
      'The user presses the button whose accessible name is exactly the given text with a pointer.',
  },
  {
    pattern: 'I press {key} on the {string} button',
    meaning:
      'The user moves focus to the button whose accessible name is exactly the given text, then presses the key.',
  },
  {
    pattern: 'I press {key}',
    meaning: 'The user presses the key, wherever focus is.',
  },
  {
    pattern: 'focus is on the {string} button',
    meaning:
      'The focused element is the button whose accessible name is exactly the given text.',
  },
  {
    pattern: 'the {string} panel is expanded',
    meaning:
      'The button whose accessible name is exactly the given text has aria-expanded="true". That button names the panel it controls.',
  },
  {
    pattern: 'the {string} panel is collapsed',
    meaning:
      'The button whose accessible name is exactly the given text has aria-expanded="false".',
  },
  {
    pattern: 'the {string} panel is visible',
    meaning:
      'The element that the button with exactly the given accessible name names in aria-controls is visible.',
  },
  {
    pattern: 'the {string} panel is hidden',
    meaning:
      'The element that the button with exactly the given accessible name names in aria-controls is not visible.',
  },
  {
    pattern: 'every panel is visible exactly when its button is expanded',
    meaning:
      'For every button with an aria-expanded attribute, the element it names in aria-controls is visible when aria-expanded is "true" and not visible otherwise.',
  },
  {
    pattern: 'at most one panel is expanded',
    meaning: 'At most one button on the page has aria-expanded="true".',
  },
]
