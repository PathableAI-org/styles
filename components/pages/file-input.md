---
name: File input
slug: file-input
kind: component
implementations:
  styles:
    behaviour: interactive
    visibility: internal
  react:
    behaviour: interactive
    visibility: public
summary: A field for choosing one or several files, which shows what is selected.
react:
  export: FileInput
  props:
    - name: label
      description: The visible text of the field's label.
    - name: hint
      description: Text under the label that helps the reader answer.
    - name: error
      description: An error your application found, such as a missing file.
    - name: id
      description: The field's `id`, unique on the page.
    - name: name
      description: The name the files are sent with in a form.
    - name: multiple
      description: Lets the reader choose several files.
    - name: accept
      description: The file types the field takes, as extensions or MIME types.
    - name: disabled
      description: Stops the reader from choosing a file.
    - name: className
      description: Utility classes added after the component classes on the input.
    - name: ref
      description: A ref to the input element.
  client-only:
    - selected-file
    - selected-files
    - invalid-file-type
    - drag-over
accessibility:
  regions:
    - id: label
      fixture: default
      selector: '#file-input-default-label'
    - id: error-label
      fixture: error
      selector: '#file-input-error-label'
  families:
    name-role-state:
      cases:
        [
          default,
          multiple,
          accepted-types,
          disabled,
          error,
          selected-file,
          selected-files,
          invalid-file-type,
          drag-over,
        ]
    keyboard:
      cases:
        [
          default,
          multiple,
          accepted-types,
          error,
          selected-file,
          selected-files,
          invalid-file-type,
          drag-over,
        ]
    target-size:
      cases:
        [
          default,
          multiple,
          accepted-types,
          error,
          selected-file,
          selected-files,
          invalid-file-type,
          drag-over,
        ]
    reflow:
      cases:
        [
          default,
          multiple,
          accepted-types,
          disabled,
          error,
          selected-file,
          selected-files,
          invalid-file-type,
          drag-over,
        ]
    text-resize:
      cases:
        [
          default,
          multiple,
          accepted-types,
          disabled,
          error,
          selected-file,
          selected-files,
          invalid-file-type,
          drag-over,
        ]
    text-spacing:
      cases:
        [
          default,
          multiple,
          accepted-types,
          disabled,
          error,
          selected-file,
          selected-files,
          invalid-file-type,
          drag-over,
        ]
    text-contrast:
      cases:
        [
          default,
          multiple,
          accepted-types,
          error,
          selected-file,
          selected-files,
          invalid-file-type,
          drag-over,
        ]
    focus-visible:
      cases:
        [
          default,
          multiple,
          accepted-types,
          error,
          selected-file,
          selected-files,
          invalid-file-type,
          drag-over,
        ]
    forced-colours:
      cases:
        [
          default,
          multiple,
          accepted-types,
          disabled,
          error,
          selected-file,
          selected-files,
          invalid-file-type,
          drag-over,
        ]
    non-text-contrast:
      cases:
        [
          default,
          multiple,
          accepted-types,
          error,
          selected-file,
          selected-files,
          invalid-file-type,
          drag-over,
        ]
    colour-alone:
      cases: [default, error]
      cues:
        default: A label in regular weight, with no error bar or message.
        error: An error message in words, a bold label and a thicker bar and border.
      distinct:
        - [label, error-label]
    reduced-motion:
      cases:
        [
          default,
          multiple,
          accepted-types,
          disabled,
          error,
          selected-file,
          selected-files,
          invalid-file-type,
          drag-over,
        ]
---

# File input

A field for choosing one or several files, which shows what is selected. Use it
through the `@pathableai/react` `FileInput`: the package ships the styles with
the component, so no consumer applies its classes. The behaviour specification
`file-input.feature` states how the field, its preview and its status follow
what the reader chooses.

## When to use

- A form that needs a document or a photo from the reader.

## Guarantees

As the server renders it, and without JavaScript, the field is a native file
input inside a drop zone with instructions. The instructions offer dragging
only for a fine pointer that can hover, through a CSS media query.

After the page hydrates, the field reaches four states that only the client
part produces:

- `selected-file`: one file is chosen. The instructions are hidden, and a
  preview shows the file's name and an icon for its type.
- `selected-files`: several files are chosen, each with its own preview.
- `invalid-file-type`: a chosen file is of a type `accept` does not name. The
  choice is removed, a message says why, and the field is marked invalid until
  an accepted choice.
- `drag-over`: files are dragged over the drop zone, which is highlighted.

The component also keeps the following, beside the specified behaviour:

- The browser holds the files. No prop sets them, and the preview and status
  follow a reset of the form.
- Files chosen before the page hydrates are shown once it hydrates.
- A disabled field has no status region.
- It generates `aria-invalid`, `aria-describedby`, the status region's `role`
  and `aria-labelledby`, and the IDs derived from the field's `id`. It drops
  those attributes, `aria-label`, `hidden`, `type`, `value` and `defaultValue`
  when they are passed to it.
- Client code is only in the internal part of `FileInput` that renders the
  field and the status region, because they all change with the files.

<!-- behaviour -->

<!-- accessibility -->

## The consumer owns

- The label and hint, and saying in text which files are wanted.
- Checking each file's type, size and content on the server: `accept` and the
  refusal in the browser are conveniences, not a safeguard.
- The `error` text for a problem the application finds, and sending the files.
- The `id` of the field, unique on the page.
