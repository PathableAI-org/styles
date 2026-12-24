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
      /Enter|Space|Shift\+Tab|Tab|Escape|ArrowUp|ArrowDown|ArrowLeft|ArrowRight|Home|End|Shift\+PageUp|Shift\+PageDown|PageUp|PageDown/,
    meaning:
      'A key on the keyboard: Enter, Space, Escape, Tab, Tab with Shift held (Shift+Tab), an arrow key (ArrowUp, ArrowDown, ArrowLeft, ArrowRight), Home, End, PageUp or PageDown, or PageUp or PageDown with Shift held (Shift+PageUp, Shift+PageDown).',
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
  {
    name: 'owner',
    regexp: /button|combobox/,
    meaning:
      'The ARIA role of a control that owns a popup: button or combobox.',
  },
  {
    name: 'popup',
    regexp: /dialog|listbox|menu|tooltip/,
    meaning:
      'The ARIA role of a popup element: dialog, listbox, menu or tooltip.',
  },
  {
    name: 'element',
    regexp: /link|field|heading/,
    meaning:
      'What a step names by its accessible name: a link (role `link`), a field (the one `input` or `textarea` element whose accessible name is exactly the given text and which is not hidden from the accessibility tree as a role query decides it: `display: none`, `visibility: hidden` or `collapse`, `aria-hidden="true"` on it or an ancestor, a closed `details` around it and `display: contents` with nothing shown hide it, and a `hidden` attribute that CSS such as `display: block` overrides does not) or a heading (role `heading`). It does not take `button`, so the existing button steps stay unambiguous.',
  },
  {
    name: 'outside',
    regexp: /panel|dialog/,
    meaning:
      'What a step presses outside of: a panel (named by the button that controls it) or a dialog (named by its accessible name).',
  },
]

/** The step vocabulary, in the order the documentation lists it. */
export const registry = [
  {
    pattern: 'the {example} example',
    kind: 'given',
    meaning:
      'The page shows the named example, as the conformance target under test renders it in the default viewport, 1280 CSS pixels wide by 720 high. Nothing is focused.',
  },
  {
    pattern: 'the {example} example at a narrow viewport',
    kind: 'given',
    meaning:
      'The page shows the named example, as the conformance target under test renders it in a narrow viewport, 320 CSS pixels wide by 720 high. The viewport has that size before the example renders. Nothing is focused.',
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
    pattern: 'the {string} column is sorted ascending',
    kind: 'assertion',
    meaning:
      'The one header cell (th) in a table head whose text content, with runs of whitespace collapsed to one space and trimmed, is exactly the given text has aria-sort="ascending".',
  },
  {
    pattern: 'the {string} column is sorted descending',
    kind: 'assertion',
    meaning:
      'The header cell found as in `is sorted ascending` has aria-sort="descending".',
  },
  {
    pattern: 'the {string} column is not sorted',
    kind: 'assertion',
    meaning:
      'The header cell found as in `is sorted ascending` has no aria-sort attribute or has aria-sort="none".',
  },
  {
    pattern: 'the cells of the {string} column read {string}',
    kind: 'assertion',
    meaning:
      'The header cell is found as in `is sorted ascending`. The texts of the cells at its position in every row of the bodies of its table, top to bottom, each with runs of whitespace collapsed to one space and trimmed, joined with ", ", are exactly the second text. A body row with no cell there fails the step, as does any cell in the head or bodies of the table with colspan or rowspan greater than 1, or rowspan 0.',
  },
  {
    pattern: 'at most one column of each table is sorted',
    kind: 'assertion',
    meaning:
      'In every table, at most one header cell (th) in the table head has aria-sort="ascending" or aria-sort="descending".',
  },
  {
    pattern:
      "every column header's sort state is ascending, descending or none",
    kind: 'assertion',
    meaning:
      'Every header cell (th) in a table head that has an aria-sort attribute has aria-sort="ascending", "descending" or "none".',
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
    pattern: 'the {string} {owner} controls the {string} {popup}',
    kind: 'assertion',
    meaning:
      'The one element with the owner role, not hidden from the accessibility tree, whose accessible name is exactly the first text names exactly one id in aria-controls; exactly one element in the document has that id, wherever it is rendered; and that element has the popup role and exactly the second text as its accessible name. The popup may be hidden.',
  },
  {
    pattern: 'the {string} {owner} is described by the {string} tooltip',
    kind: 'assertion',
    meaning:
      'The one element with the owner role, not hidden from the accessibility tree, whose accessible name is exactly the first text lists in aria-describedby the id of the one element in the document with the role tooltip whose accessible name is exactly the second text, wherever it is rendered; and exactly one element in the document has that id. The tooltip may be hidden.',
  },
  {
    pattern: 'the {string} {popup} is open',
    kind: 'assertion',
    meaning:
      'Among elements with the popup role not hidden from the accessibility tree, exactly one has exactly the given accessible name, wherever it is rendered, and it is visible. When only a hidden one has the name, the step fails as closed.',
  },
  {
    pattern: 'the {string} {popup} is closed',
    kind: 'assertion',
    meaning:
      'No element with the popup role and exactly the given accessible name is visible. The popup may be absent from the page.',
  },
  {
    pattern: 'the {string} {popup} is in the top layer',
    kind: 'assertion',
    meaning:
      'The popup found as in `is open` is in the top layer: it matches `:popover-open` (a shown popover) or `:modal` (a dialog opened with showModal).',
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
  {
    pattern: 'I type {string} into the {string} field',
    kind: 'action',
    meaning:
      'The user moves focus to the field, places the caret at the end of its value and types the text one key at a time as keyboard input (each key fires keydown, input and keyup).',
  },
  {
    pattern: 'I clear the {string} field',
    kind: 'action',
    meaning:
      'The user moves focus to the field, selects its whole value and deletes it with the keyboard, so the field fires an input event and is left empty.',
  },
  {
    pattern: 'the {string} field has the value {string}',
    kind: 'assertion',
    meaning:
      "The field's current value (the `value` property, not the attribute) is exactly the text.",
  },
  {
    pattern: 'the {string} field is masked',
    kind: 'assertion',
    meaning: 'The field is an `input` with `type="password"`.',
  },
  {
    pattern: 'the {string} field is not masked',
    kind: 'assertion',
    meaning: 'The field is an `input` whose type is not `password`.',
  },
  {
    pattern: 'the {string} button controls the {string} field',
    kind: 'assertion',
    meaning:
      'The button whose accessible name is exactly the first text names exactly one id in `aria-controls`, exactly one element in the document has that id, and it is that field.',
  },
  {
    pattern:
      'the {string} field is masked exactly when the {string} button is not pressed',
    kind: 'assertion',
    meaning:
      'The field has `type="password"` when the button has `aria-pressed="false"`, and another type when it has `aria-pressed="true"`; it fails on any other `aria-pressed` value.',
  },
  {
    pattern: 'the {string} field is invalid',
    kind: 'assertion',
    meaning: 'The field has `aria-invalid="true"`.',
  },
  {
    pattern: 'the {string} field is not invalid',
    kind: 'assertion',
    meaning: 'The field has no `aria-invalid`, or `aria-invalid="false"`.',
  },
  {
    pattern: 'I choose the file(s) {string} in the {string} field',
    kind: 'action',
    meaning:
      "The user chooses, as the field's files, files named by the text split at each comma and space. Each holds a few bytes; its type follows its extension (.pdf application/pdf, .docx the Word type, .jpg image/jpeg, .png image/png, .txt text/plain). The choice replaces the field's files and fires input and change, as a file picker does; like a drop, it does not apply `accept`. It fails when the field is not a file input or is disabled.",
  },
  {
    pattern: 'the {string} field holds the file(s) {string}',
    kind: 'assertion',
    meaning:
      "The names of the field's files, in order, joined with a comma and a space, are exactly the text.",
  },
  {
    pattern: 'the {string} field holds no files',
    kind: 'assertion',
    meaning: 'The field is a file input whose list of files is empty.',
  },
  {
    pattern: 'focus is on the {string} {element}',
    kind: 'assertion',
    meaning:
      'The focused element is the one link, field or heading whose accessible name is exactly the text. Fails when none or several exist, or the body has focus, naming what has focus.',
  },
  {
    pattern: 'the text {string} is visible',
    kind: 'assertion',
    meaning:
      'Exactly one element that is shown and not visually hidden has text content, whitespace collapsed and trimmed, exactly equal to the text, and none of its element children has that text. Shown: rendered with a non-empty box and not `visibility: hidden`; visually hidden: clipped to at most 1 by 1 pixel. `aria-hidden` does not matter.',
  },
  {
    pattern: 'the {string} live region comes to say {string}',
    kind: 'assertion',
    meaning:
      "As `the {string} live region says {string}`, but it passes as soon as the region says that text at any moment within 2 seconds, and fails with the region's last text when the time runs out. A change made by CSS alone, with no DOM change, is looked for only every 50 ms, so one that lasts less than that can be missed. The bound is in the meaning only.",
  },
  {
    pattern: 'the items of the {string} list read {string}',
    kind: 'assertion',
    meaning:
      'The one element with role `list`, not hidden from the accessibility tree, whose accessible name is exactly the first text: the text contents of its child list items, top to bottom, whitespace collapsed and trimmed (visually hidden text included), joined with ", ", are exactly the second text. Fails when no such list or several exist.',
  },
  {
    pattern: 'I press {key} on the {string} {element}',
    kind: 'action',
    meaning:
      'The user moves focus to the one link, field or heading whose accessible name is exactly the text, then presses the key. As for the button form, that element counts as the one that had focus for `focus is not lost`. Fails when none or several exist, or the element cannot take focus.',
  },
  {
    pattern: 'I hover over the {string} button',
    kind: 'action',
    meaning:
      'The user moves the pointer to the centre of the one button, not hidden from the accessibility tree, whose accessible name is exactly the text, and leaves it there. Fails when none or several have the name, or the button is not visible.',
  },
  {
    pattern: 'I hover over the {string} link',
    kind: 'action',
    meaning:
      'The user moves the pointer to the centre of the one link, not hidden from the accessibility tree, whose accessible name is exactly the text, and leaves it there. Fails when none or several have the name, or the link is not visible.',
  },
  {
    pattern: 'I hover over the {string} tooltip',
    kind: 'action',
    meaning:
      'The user moves the pointer to the centre of the one element with the role tooltip, not hidden from the accessibility tree, whose accessible name is exactly the text, and leaves it there. Fails when none or several have the name, or the tooltip is not visible.',
  },
  {
    pattern: 'I move the pointer away',
    kind: 'action',
    meaning:
      "The user moves the pointer to the top-left corner of the viewport, (0, 0), and leaves it there. Fails when an element with the role button, link or tooltip is at that point. A Given step also leaves the pointer there, so that it hovers over nothing of an earlier step's.",
  },
  {
    pattern: 'I press outside the {string} {outside}',
    kind: 'action',
    meaning:
      "For a panel, the user presses, with a pointer, the whole CSS pixel point of the viewport nearest its top-left corner that is outside both the box of the button whose accessible name is exactly the text and the box of the element that button names in `aria-controls`; it fails when there is no such point, or the button or panel is missing or duplicated. For a dialog, the user presses, with a pointer, the point one CSS pixel in from the viewport's left and top edges; it fails when no one visible dialog has exactly the name, or the point is inside its box.",
  },
  {
    pattern: 'I follow the {string} link',
    kind: 'action',
    meaning:
      'The user presses the link whose accessible name is exactly the text with a pointer. Fails when no such link or several are on the page.',
  },
  {
    pattern: 'the {string} link is current',
    kind: 'assertion',
    meaning:
      'The link whose accessible name is exactly the text has an `aria-current` attribute whose value is neither empty nor `false`.',
  },
  {
    pattern: 'the {string} link is not current',
    kind: 'assertion',
    meaning:
      'The link whose accessible name is exactly the text has no `aria-current` attribute, or its value is empty or `false`.',
  },
  {
    pattern: "the page's fragment is {string}",
    kind: 'assertion',
    meaning:
      "The fragment of the page's current URL, with its `#`, as the URL holds it (percent-encoded), is exactly the text. A URL with no fragment has the empty text.",
  },
  {
    pattern: 'I scroll to the {string} heading',
    kind: 'action',
    meaning:
      "The page scrolls, instantly, so that the top of the heading whose accessible name is exactly the text is at the top of the viewport, or as near as the page's height allows, keeping any scroll margin or scroll padding. The step then waits two animation frames, so that scroll and intersection observers have run.",
  },
  {
    pattern: 'at most one link in the {string} navigation is current',
    kind: 'assertion',
    meaning:
      'Inside the one element with the role navigation whose accessible name is exactly the text, at most one link, hidden ones included, has an `aria-current` value that is neither empty nor `false`. Fails when no such navigation or several exist.',
  },
  {
    pattern:
      'every link in the {string} navigation points to an element on the page',
    kind: 'assertion',
    meaning:
      'Every link, hidden ones included, inside the one element with the role navigation whose accessible name is exactly the text has an `href` that is a fragment (`#id`), and exactly one element in the document has that id. Fails when no such navigation or several exist.',
  },
  {
    pattern: 'the page outside the {string} dialog is inert',
    kind: 'assertion',
    meaning:
      "The dialog found as in `is open` either matches `:modal`, or every element in the document's body, other than a script, style, template or noscript element, that is neither inside the dialog nor one of its ancestors has the `inert` attribute or an ancestor with it.",
  },
  {
    pattern: 'while the {string} dialog is open, focus is inside it',
    kind: 'assertion',
    meaning:
      'When an element with the role dialog and exactly the name is visible, the focused element is that dialog or inside it; it fails when several are visible. When none is visible, it holds.',
  },
  {
    pattern:
      'the {string} panel is visible exactly when its button is expanded',
    kind: 'assertion',
    meaning:
      'The element that the button with exactly the accessible name names in `aria-controls` is visible when that button has aria-expanded="true", and not visible otherwise (a button with no aria-expanded counts as not expanded).',
  },
  {
    pattern:
      'the {string} panel has hidden exactly when its button is collapsed',
    kind: 'assertion',
    meaning:
      'The element that the button with exactly the accessible name names in `aria-controls` has the `hidden` attribute when that button\'s aria-expanded is not "true" (or it has none), and does not have it when it is "true".',
  },
  {
    pattern: 'the {string} combobox is expanded',
    kind: 'assertion',
    meaning:
      'The one element with the role combobox, not hidden from the accessibility tree, whose accessible name is exactly the text has `aria-expanded="true"`. Fails when none or several exist.',
  },
  {
    pattern: 'the {string} combobox is collapsed',
    kind: 'assertion',
    meaning:
      'The combobox found as in `is expanded` has `aria-expanded="false"`.',
  },
  {
    pattern: 'the active option of the {string} combobox is {string}',
    kind: 'assertion',
    meaning:
      'The `aria-activedescendant` of the combobox, found as in `is expanded`, names exactly one id, exactly one element has that id, and it is a shown option (role `option`, visible and not hidden from the accessibility tree) whose accessible name is exactly the second text.',
  },
  {
    pattern: 'the {string} combobox has no active option',
    kind: 'assertion',
    meaning:
      'The combobox, found as in `is expanded`, has no `aria-activedescendant`, or an empty one.',
  },
  {
    pattern: 'the options of the {string} listbox read {string}',
    kind: 'assertion',
    meaning:
      'The one element with the role listbox, not hidden from the accessibility tree, whose accessible name is exactly the first text: the text contents of its options that are not hidden from the accessibility tree, in order, with whitespace collapsed and trimmed, joined with ", ", are exactly the second text. Fails when no such listbox or several exist.',
  },
  {
    pattern: 'I press the {string} option',
    kind: 'action',
    meaning:
      'The user presses, with a pointer, the one shown option (role `option`, visible and not hidden from the accessibility tree) whose accessible name is exactly the text. Fails when none or several are shown.',
  },
  {
    pattern:
      'the {string} combobox is expanded exactly when the {string} listbox is open',
    kind: 'assertion',
    meaning:
      'The combobox, found as in `is expanded`, has `aria-expanded="true"` exactly when the listbox is open, as `the {string} {popup} is open` decides. The listbox may be absent while the combobox is collapsed; it fails when several listboxes with that name are not hidden from the accessibility tree.',
  },
  {
    pattern: 'only the active option of the {string} combobox is selected',
    kind: 'assertion',
    meaning:
      'The options with `aria-selected="true"`, hidden ones included, in the listbox the combobox (found as in `is expanded`) names in `aria-controls` are exactly the element its `aria-activedescendant` names, or none when it has none. A collapsed combobox with no active option may have no such listbox in the page.',
  },
  {
    pattern: 'the cell of the {string} button is selected',
    kind: 'assertion',
    meaning:
      'The nearest element with the role gridcell around the one button whose accessible name is exactly the text has `aria-selected="true"`.',
  },
  {
    pattern: 'the cell of the {string} button is not selected',
    kind: 'assertion',
    meaning:
      'The gridcell found as in `is selected` has `aria-selected="false"`.',
  },
  {
    pattern: 'every grid has at most one selected cell',
    kind: 'assertion',
    meaning:
      'No element with the role grid that is not hidden from the accessibility tree has two cells (role gridcell) with `aria-selected="true"`. Holds with no grid.',
  },
  {
    pattern: 'the {string} button is current',
    kind: 'assertion',
    meaning:
      'The button whose accessible name is exactly the text has an `aria-current` attribute whose value is neither empty nor `false`.',
  },
  {
    pattern: 'the {string} button is not current',
    kind: 'assertion',
    meaning:
      'The button whose accessible name is exactly the text has no `aria-current` attribute, or its value is empty or `false`.',
  },
  {
    pattern: 'the {string} button is disabled',
    kind: 'assertion',
    meaning:
      'The button whose accessible name is exactly the text is disabled (it matches `:disabled`, by its own `disabled` attribute or a disabled fieldset around it) or has `aria-disabled="true"`.',
  },
  {
    pattern: 'the {string} button is not disabled',
    kind: 'assertion',
    meaning:
      'The button whose accessible name is exactly the text neither matches `:disabled` nor has `aria-disabled="true"`.',
  },
  {
    pattern: 'every grid has one tab stop',
    kind: 'assertion',
    meaning:
      'Each element with the role grid that is not hidden from the accessibility tree has exactly one tabbable element inside it, as `the {string} {container} has one tab stop` counts. Holds with no grid.',
  },
]
