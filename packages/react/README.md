# @pathableai/react

React components for the PathAble design system, wrapping `@pathableai/styles` with idiomatic React components.

## Installation

```bash
# In a pnpm workspace
pnpm add @pathableai/react
```

Import the root stylesheet once, in your application's root (for example its
root layout or entry module):

```tsx
import '@pathableai/react/styles.css'
```

The root stylesheet loads the base CSS (tokens and font faces) and the utility
CSS of the `@pathableai/styles` copy that `@pathableai/react` resolves. It
carries no component CSS. Components never import the base or utility CSS
themselves, so leaving out the root import is an error: components render
without tokens, fonts or utility classes.

Component CSS arrives with each component: a component imports the
per-component `@pathableai/styles` CSS it renders. The package declares only
`styles.css` as having side effects, so bundlers drop the modules and CSS of
components you do not use. The main `@pathableai/react` entry point loads no
CSS.

Do not add your own `@pathableai/styles` dependency or import its stylesheets
in an application that uses `@pathableai/react`. `@pathableai/react` depends
on an exact version of `@pathableai/styles`, and the root stylesheet resolves the
copy that package uses, so the CSS always matches the installed components. A
separate dependency can resolve a different styles version.

`@pathableai/react/package.json` is exported, so tooling can locate the
installed package and resolve the `@pathableai/styles` copy it uses.

Package CSS sits in cascade layers, so application-owned CSS outside a layer
overrides it regardless of stylesheet order. Do not use the package's CSS
custom properties: they are internal and can change in any release.

Do not import a private `dist` stylesheet path or add a bundler asset
workaround.

## Agent guidance

This package ships a cross-platform Agent Skill-shaped guide. Skills installed
under an agent's discovery directory are found automatically; a guide inside
`node_modules` is version-aligned but is not automatically discovered by most
agents. To opt in without installing or copying files, add this pointer to the
consumer repository's root `AGENTS.md`, `CLAUDE.md`, or equivalent agent
instructions:

> When creating or editing UI that uses `@pathableai/react`, locate the
> installed `@pathableai/react` package and read
> `agent-guidance/pathable-react/SKILL.md` from that package before making
> changes. Read only the linked reference relevant to the task.

The usual npm layout places the guide at
`node_modules/@pathableai/react/agent-guidance/pathable-react/SKILL.md`, but
agents should resolve the installed package rather than assume that location;
pnpm workspaces and other package managers may use a different physical path.

## Usage

Import components from the main entry point:

```tsx
import { Button, Link } from '@pathableai/react'
```

The [component inventory](#component-inventory) lists every public component,
and the shipped [agent guide](agent-guidance/pathable-react/SKILL.md) documents
each one.

## Guidance

- See the `@pathableai/styles`
  [brand rules on GitHub](https://github.com/PathableAI-org/styles/blob/main/packages/styles/BRAND_RULES.md)
  for full color and typography guidance.
- See the shipped [agent guide](agent-guidance/pathable-react/SKILL.md) for
  operational rules intended for coding agents.

## Development

### Using className as Escape Hatch

Every component accepts a `className` prop. Use it with a class name from the
`@pathableai/styles` utility catalog when no prop covers what you need:

```tsx
<CardGroup aria-label="Services" className="margin-y-4 border-2px" />
```

The consumer `className` appears last in the class attribute, after the
component's own classes.

```bash
# Build the package
pnpm build
```

### Mutation testing

Every pull request gets a `Mutation testing` check that mutates the source of
the units it touches and requires each added or changed unit test to kill at
least one mutant. See [Mutation testing](../../docs/testing/mutation-testing.md)
for the rules. To mutate one unit locally, build the styles package, then run
`MUTATION_UNIT=components/Accordion pnpm test:mutation` in this package.

### Internal classes

A class that belongs to an internal implementation is not public API and is not
written in this package's consumer guidance. The component page for the
component says whether the React implementation is public or internal, and what
the `internal` folder convention is
([components/README.md](../../components/README.md#interactive-pages)).

### Component inventory

This table is generated from the React source and the component pages' front
matter. Regenerate it with `pnpm inventory:react`; `pnpm check:react-inventory`
fails when it is stale. A row with no component page is a public export outside
the component catalog.

<!-- react-inventory:start -->

| Component                 | Visibility | Realises or used by                                                                                                                                              | CSS it imports                                                                                                                                               |
| ------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Accordion`               | public     | page `components/pages/accordion.md`, fixtures `fixtures/accordion/`                                                                                             | `dist/internal/accordion.css`                                                                                                                                |
| `AccordionItem`           | public     | page `components/pages/accordion.md`, fixtures `fixtures/accordion/`                                                                                             | none                                                                                                                                                         |
| `Alert`                   | public     | page `components/pages/alert.md`, fixtures `fixtures/alert/`                                                                                                     | `css/dark-background.css`, `css/paragraph.css`                                                                                                               |
| `Breadcrumb`              | public     | page `components/pages/breadcrumb.md`, fixtures `fixtures/breadcrumb/`                                                                                           | `css/breadcrumb.css`, `css/pagination.css`                                                                                                                   |
| `Button`                  | public     | page `components/pages/button.md`, fixtures `fixtures/button/`                                                                                                   | `css/button.css`                                                                                                                                             |
| `ButtonGroup`             | public     | page `components/pages/button-group.md`, fixtures `fixtures/button-group/`                                                                                       | `css/button-group.css`                                                                                                                                       |
| `Card`                    | public     | page `components/pages/card.md`, fixtures `fixtures/card/`                                                                                                       | `css/card.css`, `css/dark-background.css`, `css/sr-only.css`                                                                                                 |
| `CardGroup`               | public     | page `components/pages/card.md`, fixtures `fixtures/card/`                                                                                                       | `css/card.css`                                                                                                                                               |
| `Checkbox`                | public     | page `components/pages/checkbox.md`, fixtures `fixtures/checkbox/`                                                                                               | `css/checkbox.css`, `css/shared-form-control.css`                                                                                                            |
| `CheckboxGroup`           | public     | page `components/pages/checkbox.md`, fixtures `fixtures/checkbox/`                                                                                               | none                                                                                                                                                         |
| `Collection`              | public     | page `components/pages/collection.md`, fixtures `fixtures/collection/`                                                                                           | `css/collection.css`, `css/tag.css`                                                                                                                          |
| `Footer`                  | public     | page `components/pages/footer.md`, fixtures `fixtures/footer/`                                                                                                   | `css/footer.css`, `css/paragraph.css`                                                                                                                        |
| `Form`                    | public     | page `components/pages/form.md`, fixtures `fixtures/form/`                                                                                                       | `css/form.css`                                                                                                                                               |
| `Icon`                    | public     | page `components/pages/icon.md`, fixtures `fixtures/icon/`                                                                                                       | `css/icon.css`                                                                                                                                               |
| `IconList`                | public     | page `components/pages/icon-list.md`, fixtures `fixtures/icon-list/`                                                                                             | `css/icon-list.css`                                                                                                                                          |
| `Link`                    | public     | page `components/pages/link.md`, fixtures `fixtures/link/`                                                                                                       | `css/dark-background.css`, `css/link.css`                                                                                                                    |
| `List`                    | public     | page `components/pages/list.md`, fixtures `fixtures/list/`                                                                                                       | `css/list.css`                                                                                                                                               |
| `MemorableDate`           | public     | page `components/pages/memorable-date.md`, fixtures `fixtures/memorable-date/`                                                                                   | `css/input.css`, `css/memorable-date.css`, `css/select.css`, `css/shared-form-control-box.css`, `css/shared-form-control.css`, `css/shared-input.css`        |
| `Pagination`              | public     | page `components/pages/pagination.md`, fixtures `fixtures/pagination/`                                                                                           | `css/pagination.css`, `css/sr-only.css`                                                                                                                      |
| `ProcessList`             | public     | page `components/pages/process-list.md`, fixtures `fixtures/process-list/`                                                                                       | `css/process-list.css`                                                                                                                                       |
| `Prose`                   | public     | page `components/pages/prose.md`, fixtures `fixtures/prose/`                                                                                                     | `css/intro.css`, `css/prose.css`                                                                                                                             |
| `Radio`                   | public     | page `components/pages/radio.md`, fixtures `fixtures/radio/`                                                                                                     | `css/radio.css`, `css/shared-form-control.css`                                                                                                               |
| `RadioGroup`              | public     | page `components/pages/radio.md`, fixtures `fixtures/radio/`                                                                                                     | none                                                                                                                                                         |
| `RangeSlider`             | public     | page `components/pages/range.md`, fixtures `fixtures/range/`                                                                                                     | `css/range.css`, `css/shared-form-control-box.css`, `css/shared-form-control.css`                                                                            |
| `Search`                  | public     | page `components/pages/search.md`, fixtures `fixtures/search/`                                                                                                   | `css/input.css`, `css/search.css`, `css/shared-form-control-box.css`, `css/shared-form-control.css`, `css/shared-input.css`, `css/sr-only.css`               |
| `Select`                  | public     | page `components/pages/select.md`, fixtures `fixtures/select/`                                                                                                   | `css/select.css`, `css/shared-form-control-box.css`, `css/shared-form-control.css`, `css/shared-input.css`                                                   |
| `SideNavigation`          | public     | page `components/pages/side-navigation.md`, fixtures `fixtures/side-navigation/`                                                                                 | `css/pagination.css`, `css/sidenav.css`                                                                                                                      |
| `SiteAlert`               | public     | page `components/pages/site-alert.md`, fixtures `fixtures/site-alert/`                                                                                           | `css/paragraph.css`, `css/site-alert.css`                                                                                                                    |
| `StepIndicator`           | public     | page `components/pages/step-indicator.md`, fixtures `fixtures/step-indicator/`                                                                                   | `css/sr-only.css`, `css/step-indicator.css`                                                                                                                  |
| `SummaryBox`              | public     | page `components/pages/summary-box.md`, fixtures `fixtures/summary-box/`                                                                                         | `css/paragraph.css`, `css/summary-box.css`                                                                                                                   |
| `Table`                   | public     | page `components/pages/table.md`, fixtures `fixtures/table/`                                                                                                     | `css/table.css`                                                                                                                                              |
| `Tag`                     | public     | page `components/pages/tag.md`, fixtures `fixtures/tag/`                                                                                                         | `css/paragraph.css`, `css/tag.css`                                                                                                                           |
| `TextInput`               | public     | page `components/pages/input-prefix-suffix.md`, fixtures `fixtures/input-prefix-suffix/`; page `components/pages/text-input.md`, fixtures `fixtures/text-input/` | `css/input-prefix-suffix.css`, `css/input.css`, `css/shared-form-control-box.css`, `css/shared-form-control.css`, `css/shared-input.css`, `css/textarea.css` |
| `AlertBox`                | internal   | used by `Alert`, `SiteAlert`                                                                                                                                     | `css/alert.css`, `css/shared-alert.css`                                                                                                                      |
| `FormFieldErrorMessage`   | internal   | used by `MemorableDate`, `Select`, `TextInput`                                                                                                                   | `css/error-message.css`                                                                                                                                      |
| `FormFieldFieldset`       | internal   | used by `CheckboxGroup`, `MemorableDate`, `RadioGroup`                                                                                                           | `css/fieldset.css`, `css/shared-form-control.css`                                                                                                            |
| `FormFieldGroup`          | internal   | used by `MemorableDate`, `RangeSlider`, `Select`, `TextInput`                                                                                                    | `css/form-group.css`                                                                                                                                         |
| `FormFieldHint`           | internal   | used by `MemorableDate`, `RangeSlider`, `Select`, `TextInput`                                                                                                    | `css/hint.css`, `css/shared-form-control.css`                                                                                                                |
| `FormFieldLabel`          | internal   | used by `MemorableDate`, `RangeSlider`, `Select`, `TextInput`                                                                                                    | `css/label.css`                                                                                                                                              |
| `FormFieldLegend`         | internal   | used by `CheckboxGroup`, `MemorableDate`, `RadioGroup`                                                                                                           | `css/legend.css`                                                                                                                                             |
| `FormFieldRequiredMarker` | internal   | used by `Form`, `RadioGroup`, `TextInput`                                                                                                                        | `css/hint.css`, `css/shared-form-control.css`                                                                                                                |

<!-- react-inventory:end -->

### Adding an official React component

Follow these rules when you add a React component for an official component.
The `TextInput` component is the pilot.

- Start from the component page in `components/` and its HTML fixtures, not
  from a legacy component.
- Give each page one public export in `src/components/<Name>/`, re-exported
  from `src/index.ts`. A static component is server-safe: no `'use client'`, state,
  effects, context or event handlers of its own. An interactive component is the
  exception: client code only in the modules the component's conformance targets
  declare as `clientModules` in `packages/behaviour-harness/targets/`, which the
  server-safe check allows, and its other parts and its content stay
  server-safe. `Button` without `defaultPressed` or `pressed` renders on the
  server. `Table` without `sortableColumns` renders on the server. `useId` is allowed.
- When an official component replaces a legacy component, delete the legacy
  component, its legacy-only stories and its legacy README section in the same
  change. Legacy stories that used it keep working without it.
- Keep internal parts, such as the form group, label, hint and error message
  in `src/internal/form-field/`, out of the public exports. A part may be
  built ahead of the component that will use it; the inventory lists it as not
  yet used by a public component. Each part imports its own per-component
  `@pathableai/styles/css/<module>.css`. A component and its parts import
  exactly the CSS modules their rendered markup needs, plus the modules the
  styles CSS manifest says those require.
- When a page prescribes text that holds an internal part, such as the
  required note that holds the required marker, the container renders it from
  a boolean prop (`Form`'s `requiredNote`) instead of the part being exported.
- When a component's examples sit in a styles-only container class that has no
  React component, such as `pathable-dark-background`, the component imports
  that container's CSS module too, so its examples render styled and the CSS
  coverage check passes.
- When a component's examples apply a styles-only class to content inside it,
  such as `pathable-intro` on a paragraph in `Prose` or `pathable-paragraph` in
  `Tag`, the component imports that class's CSS module too.
- When a page lets the consumer choose the container element, take an `as`
  prop of the allowed elements with a semantics-free default such as `div`, so
  the component never guesses sectioning semantics. The examples pass the
  element their HTML fixture uses.
- When a page asks the consumer to add a fixed role for one variant, such as
  `role="list"` on an unstyled list, the component renders that role from the
  variant prop, refuses `role` in its props types and strips it at runtime, and
  requires in its types for that variant the name the page asks for.
- Attributes a component generates or wires itself are not props. For a field
  component these are the label `for`, `aria-describedby`, `aria-invalid` and
  any other ARIA relationship that follows from its props. The types declare
  them as `never` (`Omit` alone does not refuse hyphenated JSX attribute
  names), and the component strips them at runtime, so plain JavaScript and
  spread props cannot set them. An `id` prop is used as given. Letting an
  application add its own descriptions is not supported; it would be a
  separate, additive feature, not an override.
- A field component wraps the field in `pathable-form-group` exactly where its
  HTML examples do: `TextInput` only in the error state without a prefix or
  suffix, `Select` whenever it shows a hint or an error, `RangeSlider`
  whenever it shows a hint.
- A component page realised through the props of another page's export, such
  as Input prefix and suffix through `TextInput`'s `prefix` and `suffix`,
  declares that same `react.export` with all its props and binds its own
  variants. The inventory lists every page an export realises.
- When the realised page puts its modifiers on a wrapper, the variant props
  bind to the wrapper: `TextInput` with an affix puts `width` and `state` on
  `pathable-input-group`, not on the input. The field follows that page's
  examples for the form group.
- Content props that exclude each other, such as `prefix` and `suffix`, are a
  union in the types that refuses the other.
- A field component whose control takes child elements, such as `Select`'s
  options, takes them as `children`, passed to the control.
- A field component that renders several fixed controls in one fieldset, such
  as `MemorableDate`, takes one `id` base and derives each control's ID from
  it (`<id>-month`), and takes `<part>Props` and `<part>ClassName` for each
  control. Its root native attributes, `className` and `ref` go to the
  fieldset, not the `id`. In the error state it marks the controls named in `errorParts`, all by default.
- Write a `fixtures/<slug>/<state>.jsx` example for every `<state>.html`, using
  only the public API. The parity, server-safe and CSS coverage checks are
  `pnpm --filter @pathableai/fixtures check:react-parity`, `check:react-server`
  and `check:react-css`.
- Declare `react.export` and `react.props`, with descriptions, on the page. Add
  a `react: { prop, value }` binding to every variant value. The props check in
  the React build compares them with the built types.
- A further public export that renders part of the component's own examples,
  such as `AccordionItem` beside `Accordion` or `CardGroup` around `Card`, is
  declared on the same page under `react.additional-exports` (each an `export`,
  the `classes` it renders and its `props`, with no variant bindings; a
  React-only page, whose styles implementation is internal, declares no
  `classes`), delivered with its component and re-exported from
  `src/index.ts`.
  The props check, the generated Props section and the inventory treat it like
  the main export.
- A component that renders a heading the page leaves to the page outline takes
  a required `headingLevel` prop of the levels the page allows, with no
  default. Allow `'p'` only where the page allows a title that is not a
  heading, as Process list does.
- Markup the component renders itself takes utilities through per-part class
  props named `<part>ClassName`, such as an item's `className` and
  `headingClassName`. Never add layout or style props that stand in for
  utility classes. Variant props bound to the page's modifier classes are
  separate and allowed.
- When a variant prop takes the name of a native attribute of the element the
  component renders, such as `border` on `<table>`, omit that native attribute
  from the props so the two cannot be confused.
- A variant binding may name an element modifier when the page's modifier sits
  on an inner element, as Checkbox's `variant="tile"` puts
  `pathable-checkbox__input--tile` on the input.
- A state the page draws from an attribute but that the application must also
  set as a DOM property, such as Checkbox's `indeterminate`, is a prop that
  renders only the attribute. The component sets no DOM property and adds no
  client code, and the page's React block says the application sets the
  property.
- When a page's variant axis is named for a prop the element already has, such
  as Button's `style` axis, give the React prop another name (`variant`) and
  keep the native prop, rather than omitting it.
- When a component embeds another public component's markup that imports CSS
  the outer component's examples do not need, such as `Alert`'s
  `dark-background.css` inside `SiteAlert`, render it through an internal part
  in `src/internal/` that imports only the CSS the markup needs, and let both
  components use the part. The embedded component's public API and output do
  not change.
- When a page's variant axis is named for a content prop of the component, such
  as Site alert's `heading` axis next to the `heading` content, name the
  variant prop `<axis>Variant` (`headingVariant`).
- When body content may be text or a list, take `children` for the text and a
  `list` node for the list as a union: `list` refuses `children` and
  `textClassName`, and renders in place of the paragraph, never inside it.
- A component that renders a link when given `href`, such as Button, types its
  props as a union whose link branch refuses the attributes only a button has
  (`type`, `disabled`, `form*`, `name`, `value` and the popover attributes).
- When the page puts a styles-only wrapper around the component's element,
  such as Table's scrollable container, render it from a boolean prop with the
  wrapper's fixed attributes, such as `tabindex="0"`. `className`, `ref` and
  other native attributes go to the inner element, not the wrapper.
- When a page asks the consumer to name a region by its heading with a
  literal `id`, the component generates the heading's ID, takes `<part>Id` to
  override it (used as given; an empty or missing value falls back to the
  generated one), wires `aria-labelledby` itself, and refuses
  `aria-labelledby` in its props types and strips it at runtime.
- A page whose variants differ in structure takes props as a union on the
  variant prop, and the types refuse (`never`) content a variant does not
  render: Footer's `groups` and `signUp` only with `size="big"`, and no
  `socialLinks` with `size="slim"`.
- A list inside the component's fixed structure that the page names by a
  heading the component renders is rendered through the public `List` with the
  generated heading ID (Footer's big groups).
- A heading level the page does not leave to the outline is rendered as the
  examples show, with no `headingLevel` prop.
- Put guidance that differs for React, such as consumer ownership the
  component takes over, in a `<!-- package: react -->` block beside a
  `<!-- package: styles -->` block. The installed styles page must not change.
- Regenerate the component inventory with `pnpm inventory:react`.
  `pnpm check:react-inventory` fails until you do.
- Record the change with a changeset, as the
  [changeset skill on GitHub](https://github.com/PathableAI-org/styles/blob/main/.agents/skills/changeset/SKILL.md)
  describes.
- When a page asks the consumer to repeat a class along a path, such as
  `pathable-current` on the section links of the current page, the component
  derives it from one flag on the item.
- When a page asks the consumer to keep classes and text in step with one
  state, such as which step is current, the component derives them from one
  prop, as `StepIndicator` does from `steps` and `currentStep`.
- When a page asks the consumer to choose which page links and overflow marks
  to show, the component computes the window and documents the rule on its
  page, as `Pagination` does, and takes a function that builds each link
  (`pageHref`) rather than a list. Language text the examples show gets
  defaults from the examples, overridable by an optional `text` prop.
- A component whose page wraps each item the consumer supplies in a fixed
  element, where the item is a complete public component and the component
  adds no structure of its own inside the wrapper, such as each `Button` in
  Button group's `<li class="pathable-button-group__item">`, takes the items as
  `children`, wraps each child in the fixed element keyed by the child's key,
  and counts a fragment as one item.
- When only some lists have item titles, such as `IconList`, a title
  type-checks only with a `headingLevel`, so no title renders at a guessed
  level. A list with no titles needs no `headingLevel`; one passed anyway is
  unused. Mixed lists, where only some items have a title, are allowed.
- When a page wraps the component in a semantic element whose name or language
  the consumer owns, such as Search's `<section aria-label>`, the component
  does not render it; the examples write it as plain JSX around the component.
  This differs from the styles-only wrapper rule above.
- When a component renders a fixed inner control, such as Search's input, the
  root's native attributes go to the root, and the control takes `<part>Id`
  (used as given; an empty or missing value falls back to a generated ID that
  its label always references), `<part>ClassName` and `<part>Props` for its
  other native attributes. `<part>Props` refuses in its types the attributes
  the component owns (`id`, `type`, `className`, `children`,
  `dangerouslySetInnerHTML` and any it binds to a prop), and the component
  strips them at runtime.
- A prop for the inner control that shares a native attribute name with the
  root element, such as Search's `name`, omits that attribute from the root's
  native props.
- When a page puts another public component's class on an element the outer
  component renders, such as `pathable-tag` on a Collection meta `<li>`, the
  outer component renders the class from a flag on the item and imports that
  CSS, instead of composing the public component, whose element would change
  the markup.
- When a page forbids an attribute on markup the component renders, such as
  `height` on a Collection thumbnail, the types refuse it and the component
  strips it at runtime.
- To tell which official components already have a React component, look in
  `fixtures/`. A fixture folder with `.jsx` React examples is covered and gets
  a generated React page.

#### Interactive components

An interactive component keeps the conventions above and these. The accordion
is the pilot.

- Export it as flat named exports from the main entry point (`src/index.ts`),
  such as `Accordion` and `AccordionItem`.
- Take state as props: uncontrolled with `defaultX`, controlled with `x` and
  `onXChange`. The types refuse a controlled and an uncontrolled prop together:
  the accordion takes `defaultExpanded`, or `expanded` with
  `onExpandedChange`.
- Refuse in the types (`never`) and strip at runtime the attributes the
  component generates, such as ARIA state, derived IDs and `hidden`; the
  accordion refuses `aria-expanded`, `aria-controls` and `hidden`.
- Use the smallest client boundary that works and render content on the server
  wherever the component allows. Each page records its exception to the
  server-safe guarantee.
- Follow the pre-hydration rule: a component that renders its client part
  before hydration renders the markup of its static fixture or initial state,
  and never markup that hydration then changes, except to reach one of the
  page's
  [client-only states](https://github.com/PathableAI-org/styles/blob/main/components/README.md#client-only-states).
  Only interaction changes the markup otherwise.
- Depend on the exact `@pathableai/styles` version. This is the React package's
  own decision, not a rule for every package.
- Add no runtime dependency without the maintainer's decision. Use native
  platform APIs, such as the Popover API and `Intl`, first.
- Express viewport or timing behaviour (placement, hover delay, scrolling) as
  DOM or ARIA state where possible, and otherwise record it as a deviation. New
  steps join the step vocabulary only with a person's approval.

For the page and fixture rules, see the
[component pages guide](https://github.com/PathableAI-org/styles/blob/main/components/README.md)
and the
[fixtures guide](https://github.com/PathableAI-org/styles/blob/main/fixtures/README.md).

## Peer Dependencies

Supported React version: React 19, tested against the single version in the repository's lockfile.

- `react` ^19.0.0
- `react-dom` ^19.0.0

## License

Proprietary — PathAble
