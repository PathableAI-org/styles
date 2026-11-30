---
name: pathable-react
description: Build or revise React interfaces that use @pathableai/react, including component selection, accessibility, theming, styling, and React Server Component boundaries.
---

# PathAble React

Use `@pathableai/react` as the first choice for PathAble application UI. Prefer
an existing component or composition primitive over recreating its markup with
raw HTML and `usa-*` or `pathable-*` classes.

## Work from the installed contract

- Import `@pathableai/react/styles.css` once in the application root, and
  import components only from the public `@pathableai/react` entry point. Do
  not import private `src/*` or `dist/*` paths.
- Inspect the installed package's public declaration entry when exact exports
  or props matter. Use the package [README](../../README.md) for examples and
  detailed prop documentation.
- Do not infer an exhaustive component catalog from this guide. The installed
  declarations are the version-aligned source of truth.
- If documentation and runtime types disagree, follow the installed runtime
  and types, then report the documentation drift.

> The `@pathableai/react` entry point no longer exports the components this
> guide names. The guidance is kept for reference until it is replaced; import
> only what the installed declarations export.

## Choose components by intent

- Structure pages with layout and composition components such as `Stack`,
  `Inline`, `Cluster`, `Container`, `Surface`, `Page`, `SplitLayout`,
  `SidebarLayout`, `CardGrid`, and `AppShell`.
- Build forms from `Form`, `FormGroup`, `FormStack`, `Fieldset`,
  `OptionalFormSection`, `Label`, `Hint`, `ErrorMessage`, and the supplied
  control wrappers.
- Use `Form` for short, linear forms and `FormStack` for wider multi-field or
  multi-section forms. Both render `<form>` by default, so do not nest them;
  use `FormStack as="div"` when an existing form owns submission.
- Use communication and feedback components such as `Alert`, `Banner`,
  `Modal`, `Toast`, `Loading`, `EmptyState`, `PageError`, `Skeleton`,
  `SiteAlert`, `StepIndicator`, `SummaryBox`, `ProcessList`, and `Accordion`.
- Use dedicated navigation components such as `Header`, `Breadcrumb`,
  `Pagination`, `Sidenav`, and `Skipnav` when they match the interaction.
- Use `SegmentedControl` only for two to five short choices, not for navigation
  or a large option set.
- Use `FilterableOptionList` when users must filter and select multiple entries
  from a known catalog of dozens or hundreds. Use `Checkbox` for one choice,
  `Radio` or `Select` for one-of-many selection, and `ComboBox` for one
  searchable choice. Use a product-owned remote or virtualized pattern for
  catalogs too large to render together.

## Preserve accessibility

- Give every interactive control an accessible name.
- Compose one `Input`, `Select`, `Textarea`, or `Range` directly with `Label`,
  `Hint`, and `ErrorMessage` inside `FormGroup` to receive stable IDs and
  associations automatically. Explicit non-empty IDs and ARIA attributes are
  preserved. A non-empty `aria-labelledby` opts out of automatic Label wiring;
  an explicit `aria-describedby`, including an empty string, opts out of
  automatic description wiring.
- Wire standalone controls, custom wrappers, and composite controls explicitly
  with labels and `aria-describedby`. Keep `aria-invalid`, validation state,
  and announcement timing consumer-owned.
- Use `Fieldset` for related controls that need a shared group name;
  `FormGroup` does not create group semantics and does not auto-wire multiple
  direct controls, including a supported control mixed with a native control or
  a PathAble composite such as `Checkbox`, `Radio`, `ComboBox`, `DatePicker`, or
  `DateRangePicker`, or `FilterableOptionList`.
- Use `OptionalFormSection` to disclose optional fields while retaining their
  values and normal form submission. Supply a heading level that fits the page,
  place `FormGroup` or `Fieldset` inside its body, and keep hidden-field
  validation recovery application-owned. Use `Accordion` for non-form content.
- Give `FilterableOptionList` a concise `legend` and visible `filterLabel`.
  Preserve its native checkbox Tab and Space behavior; do not add listbox roles
  or arrow-key routing. Put supporting content in option `description` or
  `meta`, and keep group-level validation and its announcements consumer-owned.
- Choose controlled `values` or `query` when application state owns them, and
  uncontrolled defaults otherwise. In external filtering mode, the application
  owns requests, loading, errors, authorization, and supplied results. Hidden
  or externally absent selected IDs remain selected and are submitted when a
  shared `name` is provided.
- Preserve native element semantics, visible focus indicators, keyboard
  behavior, and non-color cues.
- Give informative images meaningful alternative text and decorative images
  `alt=""`.
- Use `SrOnly` for text only screen readers need, such as the row name after
  repeated "Edit" links or a heading for a visually obvious region
  (`as="h2"` to `as="h6"`). Never put focusable content inside it, and do not
  add `pathable-sr-only` to elements by hand.

## Route to focused guidance

- For React Server Components, state, callbacks, portals, or USWDS browser
  JavaScript, read [server and client boundaries](references/server-and-client.md).
- For stylesheet imports, theme tokens, semantic props, or custom classes, read
  [styling and theming](references/styling-and-theming.md).
- For a component's purpose, examples, composition rules and guarantees, read
  its page, `references/components/<slug>.md` (for example `text-input.md`),
  when it has one. The package build generates these pages.
