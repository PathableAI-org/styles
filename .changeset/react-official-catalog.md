---
'@pathableai/react': minor
---

**Breaking change**: Replaces the legacy components and the theming API with
the official component catalog, drops React 18, and stops loading CSS from the
`@pathableai/react` entry point.

- **React 19 only.** The `react` and `react-dom` peer dependencies now accept
  `^19.0.0`.
- **Root stylesheet.** Importing `@pathableai/react` no longer loads the theme
  tokens, fonts, component CSS or utility CSS. The new
  `@pathableai/react/styles.css` loads the base CSS (tokens and font faces) and
  the utility CSS of the `@pathableai/styles` copy that `@pathableai/react`
  resolves, and each component imports its own component CSS. The package
  declares only `styles.css` as having side effects, so bundlers drop the
  modules and CSS of components you do not use. `@pathableai/react/package.json`
  is now exported.
- **Styles dependency.** `@pathableai/react` now depends on a caret range of
  `@pathableai/styles`, such as `^0.7.0`, instead of one exact version, so patch
  releases of `@pathableai/styles` install without a new `@pathableai/react`
  release.
- **Official components.** The package exports `Alert`, `Breadcrumb`,
  `Button`, `ButtonGroup`, `Card`, `CardGroup`, `Checkbox`, `CheckboxGroup`,
  `Collection`, `Footer`, `Form`, `Icon`, `IconList`, `Link`, `List`,
  `MemorableDate`, `Pagination`, `ProcessList`, `Prose`, `Radio`, `RadioGroup`,
  `RangeSlider`, `Search`, `Select`, `SideNavigation`, `SiteAlert`,
  `StepIndicator`, `SummaryBox`, `Table`, `Tag` and `TextInput`. Each renders
  the markup of its `@pathableai/styles` component page, renders as a server
  component without client JavaScript and imports its own CSS. Its generated
  guidance page lists its props.
- **Removed components.** `Accordion`, `ActivityList`, `AppShell`,
  `AppShellNavItem`, `Banner`, `CardGrid`, `Cluster`, `ComboBox`, `Container`,
  `DashboardHeader`, `DatePicker`, `DateRangePicker`, `EmptyState`,
  `ErrorMessage`, `Fieldset`, `FilterableOptionList`, `FormGroup`, `FormStack`,
  `Header`, `Heading`, `Hint`, `IconButton`, `IconTile`, `Inline`, `Input`,
  `Label`, `Loading`, `MediaBlock`, `Modal`, `OptionalFormSection`, `Page`,
  `PageError`, `Range`, `SegmentedControl`, `Sidenav`, `SidebarLayout`,
  `Skeleton`, `Skipnav`, `SplitLayout`, `Stack`, `Surface`, `Text`,
  `Textarea`, `Toast` and `ToastRegion` are no longer exported, with their
  types.
- **Removed types.** The entry point exports components only, no types. The
  prop and item types of the components that keep their names, such as
  `BreadcrumbProps`, `BreadcrumbItem`, `CheckboxProps`, `FormProps`,
  `IconProps`, `PaginationItem`, `PaginationProps`, `ProcessItem`,
  `RadioProps`, `SearchProps`, `SelectProps` and `Step`, are no longer
  exported.
- **Removed theming.** `createTheme`, `defaultTheme`, `ThemeProvider` and
  `themeColorToken` are no longer exported, nor are the `ThemeConfig`,
  `ThemeColors`, `DeepPartial`, `ThemeProviderProps`, `ColorScheme`,
  `TextTone`, `SurfaceTone`, `BorderTone` and `SurfaceElevation` types.
  Components render with the `@pathableai/styles` default theme.
- **Agent guidance.** `agent-guidance/pathable-react/SKILL.md` is now generated
  at build time. It states the root stylesheet import, the supported React
  versions, the Server Component boundary and the accessibility boundary,
  shows how to resolve the `@pathableai/styles` guidance from
  `@pathableai/react`, and links one page per component in
  `references/components/` and the `className` page,
  `references/class-name.md`. Each component page shows the React example for
  every state, a Props table, the React prop for each variant value and the
  React guarantees, and points to its page in `@pathableai/styles`. The
  `className` page indexes every `pathable-*` class and the components that
  render it. `references/server-and-client.md` and
  `references/styling-and-theming.md` are removed, and theming guidance is no
  longer shipped.

**Migration**:

- Upgrade `react` and `react-dom` to React 19 before installing this release.
- Import `@pathableai/react/styles.css` once in your application root, and
  remove any `import '@pathableai/react'` that was there only to load CSS. Do
  not add your own `@pathableai/styles` dependency; the root stylesheet always
  matches the installed components.
- Remove `ThemeProvider` and the theme objects built with `createTheme` or
  `defaultTheme`; there is no replacement. Replace the tone and elevation types
  with your own types.
- Replace each removed component with the official component of the same
  purpose, or with the matching `@pathableai/styles` markup. There is no
  replacement for every removed component. The closest are:
  - `Input` and `Textarea`: `TextInput`, with `multiline` for a text area.
  - `Range`: `RangeSlider`.
  - `Sidenav`: `SideNavigation`.
  - `FormGroup`, `Label`, `Hint`, `ErrorMessage` and `Fieldset` around a
    control: the `label` (or `legend`) and `hint` props of `TextInput`,
    `Select`, `RangeSlider` and `MemorableDate`, or `CheckboxGroup` and
    `RadioGroup` around choices. An error message goes in `error` with
    `state="error"` on a single-line `TextInput`, `Select` or `MemorableDate`;
    a multiline `TextInput` and `RangeSlider` have no error state.
- Replace imported prop and item types with `ComponentProps<typeof Select>`
  (and so on) from `react`.
- Official components that keep a legacy name have a new API. Read each one's
  generated guidance page; the changes most likely to affect existing code are:
  - `Alert`: add `role="alert"` or `role="status"` yourself, since there is no
    default role; pass `children` as text and inline content, since it is
    wrapped in a `<p>`; replace `slim` with `size="slim"`; give a `heading` a
    `headingLevel`; and pass `status="info"` for the info look, since it is no
    longer added for you.
  - `Breadcrumb`: replace `items` with `links`, a list of `{ href, label }`
    from the top of the site, and pass the current page's text as `current`.
  - `Button`: pass `type` yourself, since `type="button"` is no longer set and
    a button with no type inside a form submits it. Replace the `primary`,
    `save`, `continue`, `review`, `destructive` and `low-emphasis` variants
    with the default or another listed variant, `inverse` with
    `variant="outline" surface="inverse"`, and `width` and `maxWidth` with
    width utility classes through `className`.
  - `ButtonGroup`: it renders a `<ul>` that wraps each child in an `<li>`,
    not a `<div>`, and takes `<ul>` attributes.
  - `Card`: it renders an `<li>`; put cards in a `CardGroup`, which renders the
    `<ul role="list">` and needs `aria-label` or `aria-labelledby`.
  - `Checkbox` and `Radio`: pass the label as `label` instead of `children`.
    The root is a `<div>`, the label follows the input instead of wrapping it,
    and `className` goes to the visually hidden input, so wrap the choice in
    your own element for spacing or layout.
  - `Icon`: pass the `name` of a symbol in the PathAble sprite, and `sprite`
    for another sprite file, instead of drawing the SVG as `children`; pass
    `label` for an icon that carries meaning on its own.
  - `Link`: replace `presentation="external"` with `destination="external"`.
  - `List`: replace `presentation` and `items` with `as` and `marker`, and
    write the `<li>` items as `children`.
  - `Pagination`: pass `currentPage`, `totalPages` and `pageHref` instead of a
    list of items.
  - `Search`: rename `buttonLabel` to `submitText`, which takes a string, move
    `inputProps.id` to `inputId` and `inputProps.name` to the required `name`,
    and write the `<section aria-label>` that names the landmark around
    `Search` yourself. The default size now shows the submit text from 480px;
    pass `size="small"` to keep an icon-only button.
  - `ProcessList`: rename each item's `body` to `description`, drop its `id`,
    and pass the required `headingLevel`.
  - `Select`: pass the label, hint and error through `label`, `hint` and
    `error` instead of composing them in a `FormGroup`, and remove `width` and
    `maxWidth`.
  - `SiteAlert`: it renders a `<section>` with no default role, so pass
    `role="status"` or `role="alert"` yourself; replace `slim` with
    `size="slim"` and `status="default"` with no `status`; give a `heading` a
    `headingLevel`; and pass `children` as text and inline content, or several
    messages as `list`.
  - `StepIndicator`: pass `steps`, `currentStep`, `headingLevel` and
    `statusText`; the component derives each segment's state and the heading.
  - `SummaryBox`: pass `heading` and the required `headingLevel`; the
    component names the `<section>` from the heading, and `aria-labelledby` is
    not accepted.
  - `Table`: replace `presentation="borderless"`, `"compact"` and `"striped"`
    with `border="borderless"`, `density="compact"` and `rows="striped"`.
- Links to `references/server-and-client.md` and
  `references/styling-and-theming.md` no longer resolve. The Server Component
  guidance is now in `SKILL.md`.
