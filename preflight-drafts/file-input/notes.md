# File input: draft behaviour specification notes

Issue: PathableAI-org/styles#1187 (parent #1169). Draft only; nothing here is
in the repository.

## Summary

The file input is a native `<input type="file">` inside USWDS's drop zone,
with instructions, a preview of what is selected and a visually hidden status.
The draft specifies:

- choosing one file, and choosing several;
- replacing a selection;
- refusing a file whose type `accept` does not allow, and clearing that error;
- reaching the field with Tab.

Each choice is observed two ways: as the files the field holds (a new step),
and as the text of the status. The status is `role="status"`, named by the
field's label, so the existing live-region steps read it. There is one target,
`react-file-input`. It has no `-controlled` target, because no application can
set the files a reader chose, so no prop holds the selection. The feature
deliberately differs from USWDS in a few places:

- the field keeps its label as its name (no aria-label override);
- the status updates at once;
- a refused file sets `aria-invalid`.

There are 6 scenarios and 4 invariants. The draft needs six new steps, five of
which share the word "field".

## Deviations from USWDS and the WAI-ARIA Authoring Practices

All of these are also in the feature description.

1. **No APG pattern exists.** The native input carries the role, the keyboard
   (Enter or Space opens the picker) and the name.
2. **The label stays the accessible name.** USWDS sets `aria-label` on the
   input to "Drag file here or choose from folder", then "Change file", then the
   error text. That replaces the label (WCAG 1.3.1, 2.5.3). The drafted fixtures
   have no `aria-label`, so the markup contract rejects one.
3. **The status updates at once.** USWDS uses a 1000 ms `setTimeout` for screen
   readers. Announcements are out of scope, and steps do not wait.
4. **A refused file is marked invalid.** It gets `aria-invalid="true"`, and
   `aria-describedby` points at a visible message. USWDS hides the message
   (`aria-hidden`), folds it into `aria-label` and marks the target with
   `has-invalid-file`. Here the CSS should key on the input's `aria-invalid`, or
   on the message, instead of a state class.
5. **No image thumbnails** (proposal for the maintainer). Each preview shows the
   file name and a type icon (`--pdf`, `--word`, `--excel`, `--video`,
   `--generic`). USWDS's FileReader thumbnail is asynchronous, adds `is-loading`,
   and writes a data URL into `src`. No step observes it.
6. **Dragging is not specified.** No step drags, and dropping onto the input is
   native. The drag highlight is a client-only fixture state, so the contract
   still knows its class.
7. **The drag text follows a CSS media query.** It is shown under
   `(hover: hover) and (pointer: fine)`, instead of script reading
   `matchMedia`, so the server and client markup match. "choose from folder" is
   capitalised when it comes first with `.pathable-file-input__instructions::first-letter`,
   which skips the `display: none` drag text.
8. **The preview heading is `aria-hidden`.** Its "Change file" text is not a
   control, and the status already says what is selected. USWDS exposes the
   heading.
9. **Not a deviation:** a disabled field has no status, as in USWDS.

## Fixture states

All drafted (no file-input fixtures exist), in `fixtures/`:

| State               | Spec example? | Client-only (#1576)? |
| ------------------- | ------------- | -------------------- |
| `default`           | yes           | no |
| `multiple`          | yes           | no |
| `accepted-types`    | yes           | no |
| `disabled`          | no            | no |
| `error`             | no            | no (the application's own error, set by props) |
| `selected-file`     | no (reached)  | **yes**: only a reader's choice, after hydration, sets `files` |
| `selected-files`    | no (reached)  | **yes** |
| `invalid-file-type` | no (reached)  | **yes** |
| `drag-over`         | no            | **yes**: a drag event; no step or walk reaches it |

A few structural points:

- The label and hint are top-level siblings of `div.pathable-file-input`, as in
  the combo box fixtures, so the root class is a top-level element. `error`
  wraps everything in `pathable-form-group--error`. That is fine, because other
  fixtures supply the top-level root.
- The preview images use USWDS's 1×1 spacer GIF data URL as `src`, with the
  type icon as a class background.
- No `style` attribute is used anywhere.

Proposed class names, internal, mapped from USWDS:

- block and elements: `pathable-file-input`, `__target`, `__box`,
  `__instructions`, `__drag-text`, `__choose`, `__preview-heading`, `__preview`,
  `__preview-image`, `__preview-image--pdf|word|generic`,
  `__accepted-files-message`;
- `__target--drag`, instead of USWDS's `usa-file-input--drag` on the target.

Disabled styling should key on `input:disabled`, not on USWDS's `--disabled`
class. If the React component offers `aria-disabled` (USWDS does), it needs an
`aria-disabled` fixture too, or the contract rejects the attribute.

The drafted fixtures pass the repository's html-validate configuration and
Prettier, both run read-only.

## New steps

The shared noun is **field**: the one form control (`input`, `select` or
`textarea`) whose accessible name is exactly the given text and which is not
hidden from the accessibility tree. These steps fail when none or several have
the name.

1. `I choose the file(s) {string} in the {string} field`, kind **action**.
   Meaning: "The user chooses, as the files of the field with exactly the
   second text as its accessible name, files named by the first text, split at
   each comma and space. Each file holds a few bytes, and its type follows its
   extension: .pdf application/pdf, .docx the Word type, .jpg image/jpeg, .png
   image/png, .txt text/plain. The choice replaces the field's files and fires
   input and change, as a file picker does. The step fails when the field is not
   a file input, or is disabled." (In Playwright this is `setInputFiles` with
   buffers. It bypasses `accept`, as dropping a file does, which is how the
   refused-type scenario works.) Walk: **yes**, for each file input. Take one
   canned file of a type the field accepts, and, when the field has `accept`,
   one canned file of a type it does not. The canned names would be fixed in the
   walk, and the meaning would say so.
2. `the {string} field holds the file(s) {string}`, kind **assertion**.
   Meaning: "The names of the files of the field, in order, joined with a comma
   and a space, are exactly the second text."
3. `the {string} field holds no files`, kind **assertion**. Meaning: "The field
   is a file input whose list of files is empty."
4. `the {string} field is invalid`, kind **assertion**. Meaning: "The field has
   aria-invalid="true"." This can be shared with Validation (#1169) and Text
   input.
5. `the {string} field is not invalid`, kind **assertion**. Meaning: "The field
   has no aria-invalid attribute, or has aria-invalid="false"."
6. `focus is on the {string} field`, kind **assertion**. Meaning: "The focused
   element is the field." It sits beside `focus is on the {string} button` and
   is not ambiguous with it.

No focus action is needed: `I press Tab` reaches the field. The scratch check
confirmed that `file(s)` (an optional Cucumber `(s)`) matches both "file" and
"files", with no ambiguity.

## Walk

- **Current alphabet:** Enter, Space, Tab and Shift+Tab. No button has
  `aria-expanded` or `aria-pressed`. The walk therefore only ever sees the
  initial state, with and without focus on the input. Every selected, refused
  and replaced state is covered by scenarios only.
- **Needed:** "choose an accepted file" in each field, plus "choose a refused
  file" in fields with `accept`.
- **Risk to verify:** pressing Enter or Space on a focused `type=file` opens
  the browser's file chooser. The harness must check, with a self-test, that
  headless Chromium neither hangs nor leaves a pending chooser. It may need to
  listen for Playwright's `filechooser` event and cancel it.
- **Narrow width:** not needed. The drag text follows pointer type, not width.
  The walk renders at 1280 px only, with a fine pointer.
- **Cost:** a + a² + a³ sequences per example. Today: 84 per example, three
  examples, 252 sequences, about 3 to 4 minutes. With the choose actions:
  - `default` and `multiple` at a = 5: 155 each;
  - `accepted-types` at a = 6: 258;
  - 568 sequences in total, about 6 to 9 minutes on one React target, plus 6
    scenarios.

  That is within the 20-minute soft budget. If time runs tight, drop `multiple`
  from the walk; it is the same behaviour with a different count.

## Markup-contract risks

- **The internal stylesheet must define every drafted class.** Allowed classes
  are those in both the fixtures and the styles class list. A class with no rule
  in `dist/internal/file-input.css` is not in the list, so any state that uses it
  fails.
- **Copying USWDS's script** would add `data-enhanced`, `is-loading`,
  `has-invalid-file`, `aria-label` and a status with only `aria-live`. All of
  them are absent from the fixtures, so they fail. That is intended.
- **The status must keep `role="status"`.** It must have a name (here
  `aria-labelledby`, pointing at the label), or the live-region steps cannot find
  it. A status that has only `aria-live`, as in USWDS, is invisible to them.
- **`hidden` and `aria-hidden` on the instructions:** both are in the fixtures.
- **No `style` attribute anywhere.** USWDS sets none on the file input, so this
  is low risk.
- **Pre-hydration:** the server must render the drop zone, instructions and
  status exactly as `default`. The CSS media query for the drag text is what
  makes that possible. Script-built instructions would change the markup on
  hydration without reaching a declared client-only state.

## `check.mjs` output (read-only, from /home/user/styles)

`node packages/behaviour-harness/check.mjs <draft>/file-input/file-input.feature`
gives exit 1:

```text
file-input.feature:49: undefined step "the "Proof of income" field holds no files": it matches no registry entry
file-input.feature:51: undefined step "I choose the file "pay-stub-june.pdf" in the "Proof of income" field": it matches no registry entry
file-input.feature:52: undefined step "the "Proof of income" field holds the file "pay-stub-june.pdf"": it matches no registry entry
file-input.feature:58: undefined step "I choose the files "lease-2026.pdf, utility-bill-november.docx" in the "Supporting documents" field": it matches no registry entry
file-input.feature:59: undefined step "the "Supporting documents" field holds the files "lease-2026.pdf, utility-bill-november.docx"": it matches no registry entry
file-input.feature:64: undefined step "I choose the file "pay-stub-may.pdf" in the "Proof of income" field": it matches no registry entry
file-input.feature:65: undefined step "I choose the file "pay-stub-june.pdf" in the "Proof of income" field": it matches no registry entry
file-input.feature:66: undefined step "the "Proof of income" field holds the file "pay-stub-june.pdf"": it matches no registry entry
file-input.feature:71: undefined step "the "Proof of identity" field is not invalid": it matches no registry entry
file-input.feature:72: undefined step "I choose the file "notes.txt" in the "Proof of identity" field": it matches no registry entry
file-input.feature:73: undefined step "the "Proof of identity" field holds no files": it matches no registry entry
file-input.feature:74: undefined step "the "Proof of identity" field is invalid": it matches no registry entry
file-input.feature:79: undefined step "I choose the file "notes.txt" in the "Proof of identity" field": it matches no registry entry
file-input.feature:80: undefined step "I choose the file "id-card.jpg" in the "Proof of identity" field": it matches no registry entry
file-input.feature:81: undefined step "the "Proof of identity" field holds the file "id-card.jpg"": it matches no registry entry
file-input.feature:82: undefined step "the "Proof of identity" field is not invalid": it matches no registry entry
file-input.feature:88: undefined step "focus is on the "Proof of income" field": it matches no registry entry
file-input.feature:89: undefined step "I choose the file "pay-stub-june.pdf" in the "Proof of income" field": it matches no registry entry
file-input.feature:90: undefined step "focus is on the "Proof of income" field": it matches no registry entry
file-input.feature:1: @target:react-file-input names no declared target
```

- **Undefined:** only the six proposed field patterns.
- **Ambiguous:** none.
- **Existing live-region steps:** they all match.
- **Lint and invariant rules:** no problems.
- **Target:** the undeclared-target error was expected.

A scratch re-run with the proposed entries added to an in-memory copy of the
registry left only the target error.
