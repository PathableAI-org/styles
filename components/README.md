# Component pages

This folder is the private workspace `@pathableai/component-pages`. Its pages
are in [`pages/`](pages/): one Markdown page per component, named after its
slug (`pages/button.md`). A page is
the product specification of the component: what it is for, an example, its
variants, how to compose it, what it guarantees and what the
consumer owns. Together with the exact HTML in `fixtures/`, these pages are the
shared source for human product documentation and version-matched consumer
agent guidance; neither output maintains its own component semantics or
snippet. Every published copy is built from them:

| Audience or retained target | Built output                                                                                                                                                                               | Examples                                                                                                                   | Committed |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- | --------- |
| Styles consumer agents      | `packages/styles/components/<slug>.md`, `index.md` and `SKILL.md`, shipped in `@pathableai/styles`                                                                                         | HTML (fixtures)                                                                                                            | No        |
| People, on GitHub Pages     | The styles Storybook's **Design tokens**, **Utilities**, **Settings** and **Component pages** sections (`apps/storybook/generated/`)                                                       | Live previews with the HTML (fixtures) and, where the folder has React examples, the JSX after it; none on a settings page | No        |
| React consumer agents       | `packages/react/agent-guidance/pathable-react/SKILL.md`, `references/component-index.md` and `references/components/<slug>.md`, generated at build time and shipped in `@pathableai/react` | JSX (`fixtures/<slug>/<state>.jsx`)                                                                                        | No        |

The generator is [`scripts/component-docs/`](../scripts/component-docs/). The
styles `build` writes the installed styles pages, and the Storybook
`storybook` and `build-storybook` scripts write the human product pages.

The `component-docs react` command (the docs generator's bin, called from the
React package folder) runs at the end of the `@pathableai/react` `build` and writes one `<slug>.md` for each covered page
(for example `text-input.md`). The output directory is not committed, and no
index is generated. There is no drift check: the build regenerates the pages
every time, and a source or example problem fails the build.

## The consumer guidance entry point

`components/entry-point.md` is the source of the consumer guidance entry
point. It is not a component page: the page list, the index, the Storybook and
the React pages leave it out. The styles build writes it to
`packages/styles/components/SKILL.md` with generated Agent Skill front matter.

- It may use `<!-- package: … -->` blocks but no example or css-files
  placeholders.
- Its one top-level heading is `# {{title}}`, shared by both packages; each
  build replaces the token with its package's title (`PathAble Styles`,
  `PathAble React`). The token must appear exactly once.
- It routes to `index.md` and states package-wide rules only: choosing a page,
  loading the CSS, the accessibility boundary, a link to the brand rules and
  how to report a bug. Never put component
  prose in it; that belongs on the component's page.
- The styles check verifies that its links resolve inside the package and that
  its imports resolve through `exports`.

The React build (its `component-docs react` step) writes it to
`packages/react/agent-guidance/pathable-react/SKILL.md`, beside `references/`.
The file is not committed, and the whole `packages/react/agent-guidance/`
folder is generated. It has generated front matter of only `name` and
`description`, and stays under 8 KiB. Two more tokens may appear only inside a
`<!-- package: react -->` block, each exactly once; any other `{{…}}` text is
an error, and either of them left in the styles output is too:

- `{{react-versions}}` (inline) becomes the `peerDependencies` of
  `packages/react/package.json`, in key order, each as `` `name` `range` ``,
  joined with commas and a last "and".
- `{{react-component-pages}}` (a paragraph on its own) becomes one link to the
  component index, `references/component-index.md`, so the entry point's size
  does not depend on how many components are covered.

The React build also writes the component index. It has a title, a link back to
`SKILL.md` and one ``- [`Export`](components/<slug>.md)`` line for each covered
page, sorted by export, or a sentence saying no component has a page. The line
is a bare link with no summary. An export listed for more than one page appears
once for each page, with the page name in parentheses inside the link text, as
``- [`TextInput` (Input prefix/suffix)](components/input-prefix-suffix.md)``,
sorted by export and then page name.

The styles entry point has one token of its own, `{{accessibility-report}}`. It
must appear exactly once, inside a `<!-- package: styles -->` block, and the
react output rejects it as unknown. The styles build replaces it with a
Markdown link to the accessibility claims report attached to the GitHub release
of the `@pathableai/styles` version in `packages/styles/package.json`.

The React checks are `pnpm check:agent-guidance`, which checks the guidance in
the packed packages and fails until both packages are built, and `scripts/tests/react-entry-point-resolve.test.mjs`, which
runs the instruction that resolves the styles guidance.

Edit only the source pages here. Never edit built output.

## Four kinds of page

The `kind` front matter field decides what a page documents. It does not say how
a component behaves in a package: a `component` page's `implementations` field
does ([Component pages](#component-pages-and-their-implementations)). Each kind
has its own Storybook section, in this order. `token`, `utility` and `component`
have their own heading in the styles `index.md` (a component is listed only when it is
static and public in styles); `settings` has none.

| `kind`      | Documents                                               | Slug                                                                    | Storybook section   |
| ----------- | ------------------------------------------------------- | ----------------------------------------------------------------------- | ------------------- |
| `token`     | A group of USWDS design tokens, as the CSS outputs them | `tokens-<uswds path>`, the path under `/design-tokens/` with `/` as `-` | **Design tokens**   |
| `utility`   | A family of unprefixed USWDS utility classes            | `utilities-<uswds slug>`, the segment under `/utilities/`               | **Utilities**       |
| `settings`  | How the build configures USWDS (information only)       | `settings`, or `settings-<name>` for one USWDS settings file            | **Settings**        |
| `component` | One component, in one or more packages                  | The component name, such as `button`                                    | **Component pages** |

Utility and token pages describe names that USWDS does not prefix, which
`@pathableai/styles` keeps unchanged (`margin-x-2`, `tablet:padding-3`). They
have no `styles-class` and no `variants`, and take a `uswds` link to the
matching page on designsystem.digital.gov instead; a utility page also lists
the class patterns it defines in `classes`, all unprefixed: the package has
no `pathable-` utility classes. A page or fixture may cite a `pathable-` class
in `dist/utilities.css`, with or without a `hover:` prefix, only when some
page's `classes` declares it, so a `pathable-` utility added by mistake fails
the checks. `<name>` in a pattern matches one or more of `a-z`, `0-9` and `-`. A token page has no
classes: its fixtures show the tokens through the utility classes that read
them. The sections, in order:

- `utility`: When to use, Example, Classes, Variants, States, Guarantees, The
  consumer owns.
- `token`: When to use, Example, Values, Utilities, States, Guarantees, The
  consumer owns. **Values** is a table of token, PathAble value and notes,
  marking each value as a brand choice or the USWDS default; **Utilities**
  lists the class suffixes that encode the values, linking to the utility
  pages.
- `component`, static and public in styles: When to use, Example, Variants, Composition, Guarantees,
  Accessibility, The consumer owns. **Accessibility** is generated, from
  `<!-- accessibility -->` placed as the last block of `## Guarantees`; it is
  required exactly once on a page with an `accessibility` declaration and
  forbidden on any other, and the React target does not show it. Every
  page's The consumer owns names what the accessibility checks leave to the
  application. An axis in the `variants` front matter may set
  `default-modifier: true` when its default value also has a modifier class
  that gives the same look, kept for markup that names the status. The
  checker then requires that class's rule, and the default's `styles`
  binding is still `none`.

  Every component static and public in styles declares the accessibility claims
  it makes in the `accessibility` field; any other component page may too (see
  [Interactive pages](#interactive-pages)), no other kind. A new such page
  enrolls when it is added, and one without the field fails the
  claims check. See
  [Accessibility claims](../docs/testing/accessibility-claims.md) for its
  format and rules.

  Each axis in `variants` has a `default` and a `values` list. Every value is
  an object with a `value`, a `description` (what it is for, one non-empty
  sentence) and a `styles` binding: `none` for the axis default, otherwise the
  value's own modifier class, exactly `<styles-class>--<value>`, or an
  element modifier named for the value, `<styles-class>__<element>--<value>`
  (as Checkbox's tile is on the input), which is a class rule in the compiled
  CSS. Every root modifier (`<styles-class>--<value>`) the CSS has for the
  class must be bound by some value. A value that lacks a `description` or a
  `styles` binding fails the build and the checker. An alias such as `small`
  for `sm` is its own value with its own binding.

  ```yaml
  variants:
    - axis: style
      default: default
      values:
        - value: default
          description: The main action on a page.
          styles: none
        - value: secondary
          description: A supporting action in the secondary colour.
          styles: pathable-button--secondary
  ```

  A page the React package covers also declares its React side. The `react`
  front matter field names the `export` and lists the other public `props`
  (each a `name` and a one-sentence `description`; inherited HTML attributes
  such as `className` are not declared), and every variant value gains
  `react: { prop, value }`, the React prop and value that select it, the
  axis default included. Values of one axis bind one prop, and a declared
  prop is never also a variant's prop. Quote a value YAML would not read as a
  string. A page may declare further public exports that render part of the
  component's examples in an optional
  `react.additional-exports` list, each an `export`, its `classes` (the
  `pathable-*` classes it renders, such as `pathable-card-group`, which the
  `className` page credits to it rather than to the main export; a React-only
  page declares none) and `props`
  of the same shape, such as `CardGroup` around `Card` or `AccordionItem`
  beside `Accordion`; variant bindings bind only the main
  `export`, and no export name repeats on the page. An optional
  `react.client-only` list declares
  [client-only states](#client-only-states). An uncovered page may
  declare `react`; the checker reads only its
  shape. The installed styles page does not show the declarations: its front
  matter has no `react` key, top level or in a variant value, and is otherwise
  unchanged. Write `react` in block form, and not first in a list item, so the
  styles build can drop it.

  ```yaml
  react:
    export: Button
    props:
      - name: label
        description: The visible text of the button.
  variants:
    - axis: style
      default: default
      values:
        - value: default
          description: The main action on a page.
          styles: none
          react:
            prop: style
            value: default
        - value: secondary
          description: A supporting action in the secondary colour.
          styles: pathable-button--secondary
          react:
            prop: style
            value: secondary
  ```

- `settings`: Not public API, then Values on every page but the overview.
  See [Settings pages](#settings-pages).

**No page names a custom property.** The package's runtime CSS custom
properties are internal implementation, not consumer API, so none is public.
No page of any kind (static, utility, token or settings) names one, and the
checker fails any page that does. Do not deny that they exist either.

**The public contract of a utility or token page is the compiled CSS only.**
Consumers import `@pathableai/styles` as CSS. These pages therefore document
class names and the values the classes output, and nothing else:

- no Sass: no `@use`, no functions such as `units()` or `color()`, no `u-*`
  or grid mixins, no `$theme-*` or `$*-settings` variables, and no
  instruction to enable a class "through settings". A class the package does
  not output is simply not in the contract; do not tell consumers how to turn
  it on. There are no `## Sass` or `## Settings` sections;
- guarantees are about compiled CSS for a class (selector, computed property
  and value at PathAble defaults), never about Sass functions, and carry no
  `status:` line;
- where a value exists because of a PathAble brand choice, say so in plain
  words ("PathAble outputs `text-semibold` at weight 600"). Where the USWDS
  website differs from what 3.14.0 compiles, add one short note saying so.
  How the package configures USWDS for the build is contributor material
  (`docs/styles/uswds-build-settings.md`), not linked from these pages.

A utility or token page must have at least one fixture, shown with
`<!-- examples -->` under **States**. Every other rule holds: one example, no `usa-` anywhere, and every
class in an example, fixtures included, must be a class selector in the
compiled CSS.

Links to another component page are plain relative links (`utilities-border.md`
or `tokens-color.md#anchor`). They resolve as files in the styles package; the
Storybook render rewrites each into the docs route of that page.

## Component pages and their implementations

A page with `kind: component` documents one component. The kind only tells it
from a utility, token or settings page; what the component is in each package is
the required `implementations` field. Nothing reads `kind` to answer a
per-package question: code asks the helpers the workspace exports
(`isStaticPublic(page, pkg)`, `isInteractiveIn(page, pkg)`,
`isInteractiveAnywhere(page)`, `isInternalOnly(page)`, `isReactOnly(page)`,
`showsReactBehaviour(page)`, `notesReactBehaviour(page)`, `implementationOf(page, pkg)`
and `isComponentPage(page)`), so each check, renderer and gate asks about its own
package. `showsReactBehaviour` is whether the React implementation is public and
interactive, so the React and Storybook outputs show a Behaviour section;
`notesReactBehaviour` is that and a static, public styles implementation, so the
styles page notes that the behaviour is React only.

```yaml
implementations:
  styles:
    behaviour: static
    visibility: public
  react:
    behaviour: static
    visibility: public
```

`implementations` is a non-empty mapping whose keys are packages (`styles` and
`react`; a package the component does not exist in is left out). Each package
has exactly two keys: `behaviour` (`static` or `interactive`) and `visibility`
(`public` or `internal`). Write it in block form. It is required on a component
page and rejected on every other kind, and no target ships it. `kind: static` and
`kind: interactive` are no longer kinds: a page that declares either fails and
names `kind: component`. A page `interactive` in any package must declare
`react` with `visibility: public`.

A component that is **static and public in styles** is a static page: it has
`styles-class`, `variants` and `guarantees`, the static sections, the
placeholders, the single html example, the official fixture folder and every
check against the compiled CSS, and it is listed in the styles `index.md`. Its
`react` front matter is allowed when the page has a React implementation, and
rejected otherwise; a page with no React implementation has no React examples
(`fixtures/<slug>/*.jsx`), props or guidance.

Where the React package has examples for a page, every fixture has one, except
the page's [client-only states](#client-only-states).

Static or interactive is per package, and behaviour may land in one package
before the others. A component may be implemented in the packages in any order:
every component is meant to reach every package eventually, not all at once,
and may be left out of a package where it makes no sense, except that a
component interactive in any package always has a public React implementation.
Styling of a component and of its interactive states lives in
`@pathableai/styles` SCSS: public when a static consumer can render the state,
an internal styles implementation when only PathAble's own packages consume it.

## Interactive pages

A component interactive in some package has its behaviour specified once and
implemented and verified separately in each package that has an implementation.

- **Front matter**: `name`, `slug`, `kind`, `summary` and `implementations`,
  and, when its styles implementation is not static and public, nothing else
  (a page static and public in styles has its usual fields; a React-only page
  may also declare `variants`, see below).
- **Sections**: a page whose styles implementation is not static and public has
  `## When to use`, `## Guarantees` and `## The consumer owns`, in any order,
  after the title and a paragraph that starts with the summary.
- **Behaviour specification**: the file `<slug>.feature` in the pages folder,
  beside the page, required exactly when some package's `behaviour` is
  `interactive`. It governs only the conformance targets it declares (its
  `@target:` tags): an implementation in a package it declares no target for,
  such as a static, public styles implementation, is outside it. The page check fails when it is missing. The behaviour
  harness check lints it and checks its steps and targets
  ([Behaviour specifications](../docs/testing/behaviour-specifications.md)).
- **Behaviour marker**: the HTML comment `<!-- behaviour -->` appears exactly
  once in the body, inside the `## Guarantees` section (before the next `##`
  heading), exactly when some package's `behaviour` is `interactive`, and on no
  other page. The page check rejects a marker elsewhere. It is an HTML comment,
  so no rendering shows it.
- **Rendering**: when the React implementation is public and interactive, the
  React page and the Storybook page show the generated Behaviour section in
  place of the marker. A page whose styles implementation is static and public
  shows, on its styles page, a note in that place that the behaviour is
  available in `@pathableai/react` only for now, and its Behaviour section
  names `@pathableai/react` as the implementation verified against the
  `.feature` file. The guidance check fails when such a page's packed React
  page has no Behaviour section.
- **Exemptions**: a component page whose styles implementation is not static and
  public is exempt from the static-page rules: the
  Example, Variants and Composition sections, `styles-class`, `variants`,
  `guarantees` front matter, the `<!-- variants -->`,
  `<!-- accessibility -->` and `<!-- css-files -->` placeholders, the single
  html example, the required `accessibility`
  declaration, the official fixture folder and every check against the compiled
  CSS.
- **Accessibility claims**: such a page may declare `accessibility`,
  in the format of
  [Accessibility claims](../docs/testing/accessibility-claims.md#declaration),
  and does not have to. When it does, the claims check evaluates the claims on
  the page's canonical HTML fixtures, in `fixtures/<slug>/`, like a static
  page's, and the declaration cannot be taken back. The claims cover what the
  fixtures show, which is the styling; the behaviour that changes a state is
  verified by the page's `.feature` file. The page puts the
  `<!-- accessibility -->` placeholder as the last block of `## Guarantees`,
  after the behaviour marker.

An implementation is **internal** when it is a building block that consumers
never name. A folder named `internal` marks it:

- styles source `packages/styles/src/internal/` and compiled output
  `packages/styles/dist/internal/`;
- React source `packages/react/src/internal/`.

An entry in an internal folder (a file such as `_accordion.scss` or
`accordion.css`, or a folder such as `accordion/`) belongs to the page whose
slug is the entry's base name without a leading `_` and without its extension.
The styles check `check:component-pages` requires the folders and the page to
agree: `implementations.<package>.visibility: internal` needs an entry for the slug in
that package's internal folder (styles: source or compiled output); `public`,
or no entry for the package, allows none; and a styles entry no component
page declares internal is an error. `packages/react/src/internal/` already holds
shared helpers of public components, so a React entry is constrained only when
the slug has a component page that is not static and public in React and is
either interactive in some package or declares React internal (any other
page's entry, and any entry of a utility, token or settings page, is a
shared helper), and there is no orphan rule for React.

A page whose implementations are all internal, which no component interactive
in any package can be, is not consumer API, so the Storybook, the styles
package's component pages and the styles `index.md` leave it out. The compiled
guidance check also fails when packed styles or React guidance names a class
defined under `dist/internal/`, and when a source fixture or source page of any
other component, or of the owning component without the internal declaration,
names one. The harness renders the fixtures of a page whose styles
implementation is internal with that page's `dist/internal/<slug>.css`, beside
the CSS modules the fixture needs, in the fixture, claims and visual checks.
The internal file is in no CSS module, bundle or entry point. The styles
`index.md` lists only components static and public in styles, then, under
`## Available only through @pathableai/react`, one line for each React-only page.

A **React-only page** is a page whose React implementation is public and
interactive and whose styles implementation is internal (`isReactOnly(page)`, the one place the rule
is written; every behaviour below is gated on it, so no other page changes).
It renders as follows:

- **Front matter**: `variants` is allowed, optional and in the shape of a
  static page's: each value has its `styles` binding, which is the internal
  class or `none` (a `pathable-` class name, or `none`), and its `react`
  binding, whether or not the page declares `react`. A page whose React
  implementation is static and public, with styles internal, is not
  React-only and behaves as it did before.
  A further export under `react.additional-exports` declares no `classes`, and
  the checker rejects them there; every other page keeps them required.
- **React page**: the variants table has no Class column (`| Axis | Value |
React | What it is for |`). The generated Props section goes before
  `## Variants`, or before `## Guarantees` when the page has no Variants. The
  `<!-- behaviour -->` marker becomes a generated Behaviour section built from
  the behaviour specification (`renderBehaviour`): its scenarios, invariants
  and, when the specification states any, its deviations from the references.
  The React target throws when it is given no specification to read.
- **Styles package**: no page file. The `index.md` line has the component's
  name, summary and the sentence that it is available only through
  `@pathableai/react`, and names no class and links nothing. The React
  `className` page leaves the page out and credits none of its classes.
- **Checks**: the guidance check (`pnpm check:agent-guidance`) and the page
  check (`check:component-pages`) fail when its React page, or for the page
  check its Storybook output too, prints a Class column or names an internal
  class inside a code panel (`reactOnlyOutputProblems`, in
  `@pathableai/component-docs/react-only`).

### Client-only states

A component's client part may produce markup, states and classes only after
hydration.

- Every state that only the client part reaches, with its classes and ARIA,
  `role`, `hidden` and `data-*` attributes, appears in a canonical HTML fixture
  that the page declares client-only. An element with no class is included,
  although the markup contract does not check tag names.
- A state that a prop can produce on the server is not client-only. It keeps
  its React example and its parity checks.
- A client-only part that needs its own styling has a named
  `pathable-<component>__<element>` class, never a structural selector.
- The class follows the visibility of the page's styles implementation: public
  where that is public, internal where it is internal. A page never mixes the
  two. The maintainer accepts each new public class before work on it starts.
- Hydration changes the markup only to reach a state declared client-only. The
  page names that state under `## Guarantees`.

Reviewers, not a check, hold two parts of this rule: that a part is styled by a
named class, and that no prop could render the state on the server.

A page declares these states in `react.client-only`, an optional list of
fixture state names (the file name without `.html`), with no name twice. The
page's styles implementation may be public or internal.

```yaml
react:
  client-only:
    - no-actions
```

- A declared state has `<state>.html` and no `<state>.jsx`. A declaration that
  names a missing fixture, or one that has a React example, fails.
- The React coverage rule, the parity and pre-hydration parity checks and the
  React documentation generator skip a declared fixture: the React page and the
  React code of the Storybook stories leave it out. The styles page and styles
  stories keep it.
- The styles checks, the accessibility claims check and the markup contract
  still read it.
- An undeclared fixture with no React example still fails in a folder that has
  any React example.

`clientOnlyStates(page)` reads the list. The harness contract check and the
docs generator run the coverage and declaration rules.

## Settings pages

A `settings` page records how the build sets the USWDS Sass settings
(`$theme-*`, passed to `@use 'uswds-core' with (...)` in
`packages/styles/src/_uswds-theme.scss`). It is information for people who
want to know why a token or class has the value it has. It is not consumer
documentation: the package ships compiled CSS, a consumer cannot set these
settings, and they are not part of the public API.

- Pages: `settings.md` (name "Overview": what USWDS settings are, why ours are
  fixed, how to get the effect from the documented tokens, utilities and
  components, and the settings groups left at USWDS defaults) and one
  `settings-<name>.md` for each USWDS settings file the build overrides
  (`settings-general.md`, `settings-color.md`, `settings-typography.md`,
  `settings-components.md`).
- Front matter: `name`, `slug`, `kind` and `summary`, and optionally `uswds`,
  a link under `https://designsystem.digital.gov/documentation/settings/`
  (an anchor is fine). No `styles-class`, `variants`, `classes` or
  `guarantees`: there is no consumer contract to guarantee or test.
- Sections, in order: **Not public API** first, which says plainly, near the
  top, that the page is information only and the settings are not public API.
  Every page but the overview then has **Values**, a table of every setting
  the build sets, with the columns Setting, USWDS default, PathAble value and
  Notes. List a setting that is set to its USWDS default too, and mark it
  "Same as default". Other sections may follow.
- Take every value from `_uswds-theme.scss` and every default from the USWDS
  3.14.0 settings files. Do not invent a value.
- No fixtures, no `<!-- example -->` placeholders, no package blocks and no
  `html` code blocks. The page may name Sass settings; it names no custom
  property and no `usa-` class.
- A settings page renders to the Storybook only. The styles build does not
  write it into the package, it is not in the styles `index.md`, and the React
  guidance does not include it. It links to other pages as any page does.

## What a page contains

The front matter fields and the required sections are checked by
[`check-component-pages.mjs`](../packages/styles/scripts/check-component-pages.mjs),
whose header lists every rule. Run it after building styles:

```sh
pnpm --filter @pathableai/styles build
pnpm --filter @pathableai/styles check:component-pages
```

## What a page describes

A page describes the contract the component should have, stated as if it
already held. It has no `status:` on its guarantees and no language about what
the stylesheet does or does not do yet ("today", "not yet", "has no effect").
Where the implementation falls short of a page, the gap is tracked in an
issue, and the page stays as written. A guarantee has only an `id` and a
`claim`. Quote a claim that contains a space followed by `#`, such as one
naming a hex colour, because YAML otherwise reads the rest of the line as a
comment; check-component-pages fails such a claim.

The front matter `name:` is the human name of the matching USWDS component
(`Button group`, `Icon list`, `Input prefix/suffix`), and the page's `# H1`
repeats it. The slug and file name stay in kebab case.

### Writing an example

Every example follows the USWDS example for the same component:

1. Start from the current USWDS example markup and its complete class list.
2. Rename the prefix to `pathable-`, so the current-item class is
   `pathable-current`. Page text never names the USWDS prefix.
3. Use PathAble brand values wherever a theme value is involved.
4. Use realistic PathAble product content, not placeholder text.
5. Do not change the tags, the child hierarchy, the element classes, where a
   modifier sits or the ARIA relationships.
6. Icons inside a component reference the sprite with `<use>`, as USWDS does,
   and are not drawn with inline paths.

Pages follow USWDS 3.14.0.

## What a component owns

A component's pull request should touch only that component's own files.
Then two components can be built side by side without conflicting or
claiming the same number. This section is the one place that says what a
component owns and which shared files its pull request may still change. It
applies to every component, static or interactive, in both packages.

A component owns these, each found by its slug or name, never through a list
kept somewhere else:

- **Its page and fixtures:** `components/pages/<slug>.md`, any
  `components/pages/<slug>.feature` and `fixtures/<slug>/`.
- **Its conformance targets and client modules:** an interactive component
  declares its targets in its own file,
  `packages/behaviour-harness/targets/<slug>.mjs`. Each target lists its
  behaviour `modules` and the `clientModules` among them that may hold client
  code. The behaviour harness finds the file by itself, and the server-safe
  and packed-guidance checks read the client modules from the targets
  ([Targets](../packages/behaviour-harness/README.md#targets)).
- **Its USWDS deviations:** entries in its own register,
  `packages/styles/deviations/<slug>.md`. A new entry is numbered within the
  component, as `DEV-<slug>-<n>`; older `DEV-nnn` entries keep their ids
  ([Numbering](../packages/styles/deviations/README.md#numbering)).
- **Its internal stylesheet:** a component whose styles implementation is
  internal has `packages/styles/src/internal/_<slug>.scss`, and its partials
  in `packages/styles/src/internal/<slug>/`. The styles build compiles every
  such top-level file it finds, so no build command names the component. A
  partial that another component also uses belongs to the component whose
  folder holds it; a change to it is a change to that component.
- **Its React component:** `packages/react/src/components/<Name>/`, exported
  from the React entry point, `packages/react/src/index.ts`, on one line at
  its place in alphabetical order of the first exported name, never at the
  end. Two new components then conflict only when their names fall in the
  same gap.
- **Its Storybook conformance stories**, when it has targets:
  `apps/storybook/conformance/<slug>.stories.tsx`.

No prose, test or script may keep a list of components, their targets, their
client modules or their deviations. Documentation points to where they are
declared instead, and a test reads the declarations or uses synthetic names.
A copy goes stale with the next component and makes every component pull
request edit the same lines. Where such a list still exists, an open child
issue of the
[component ownership epic](https://github.com/PathableAI-org/styles/issues/1169)
removes it; a component pull request does not add to it.

Only these shared files may stay shared, because each is one view of the
whole catalog:

- the [catalog scope](#catalog-scope) table below, which classifies every
  USWDS component;
- the generated React component inventory in
  [`packages/react/README.md`](../packages/react/README.md#component-inventory),
  which `pnpm inventory:react` regenerates and `pnpm check:react-inventory`
  keeps current.

A component's pull request changes each of these only in its own row, or by
regenerating it.

## Catalog scope

Every component in the USWDS component overview is classified here. An included
component may be interactive in a package, its row showing its per-package
state. A component may still be excluded for product fit when PathAble has no
use for it; its row says so. The styles page check (`check:component-pages`)
fails unless the table lists exactly the USWDS catalog and every row but Data
visualizations, Identifier and Typography is included, and the page rules
([Checking pages](#checking-pages)) fail a page interactive in a package without
a public React implementation.

| USWDS component     | Scope                                                                     |
| ------------------- | ------------------------------------------------------------------------- |
| Accordion           | Included (`accordion`): interactive in React, internal in styles          |
| Alert               | Included (`alert`)                                                        |
| Banner              | Included (`banner`): interactive in React, internal in styles             |
| Breadcrumb          | Included (`breadcrumb`)                                                   |
| Button              | Included (`button`)                                                       |
| Button group        | Included (`button-group`)                                                 |
| Card                | Included (`card`)                                                         |
| Character count     | Included (`character-count`): interactive in React, internal in styles    |
| Checkbox            | Included (`checkbox`)                                                     |
| Collection          | Included (`collection`)                                                   |
| Combo box           | Included (`combo-box`): interactive in React, internal in styles          |
| Data visualizations | Omitted: USWDS gives guidance, not component markup                       |
| Date picker         | Included (`date-picker`): interactive in React, internal in styles        |
| Date range picker   | Included (`date-range-picker`): interactive in React, internal in styles  |
| File input          | Included (`file-input`): interactive in React, internal in styles         |
| Footer              | Included (`footer`)                                                       |
| Form                | Included (`form`)                                                         |
| Header              | Included (`header`): interactive in React, internal in styles             |
| Icon                | Included (`icon`)                                                         |
| Icon list           | Included (`icon-list`)                                                    |
| Identifier          | Excluded for product fit: static, but a federal agency identity pattern   |
| In-page navigation  | Included (`in-page-navigation`): interactive in React, internal in styles |
| Input mask          | Included (`input-mask`): interactive in React, internal in styles         |
| Input prefix/suffix | Included (`input-prefix-suffix`)                                          |
| Language selector   | Included (`language-selector`): interactive in React, internal in styles  |
| Link                | Included (`link`)                                                         |
| List                | Included (`list`)                                                         |
| Memorable date      | Included (`memorable-date`)                                               |
| Modal               | Included (`modal`): interactive in React, internal in styles              |
| Pagination          | Included (`pagination`)                                                   |
| Process list        | Included (`process-list`)                                                 |
| Prose               | Included (`prose`)                                                        |
| Radio buttons       | Included (`radio`)                                                        |
| Range slider        | Included (`range`)                                                        |
| Search              | Included (`search`)                                                       |
| Select              | Included (`select`)                                                       |
| Side navigation     | Included (`side-navigation`)                                              |
| Site alert          | Included (`site-alert`)                                                   |
| Step indicator      | Included (`step-indicator`)                                               |
| Summary box         | Included (`summary-box`)                                                  |
| Table               | Included (`table`)                                                        |
| Tag                 | Included (`tag`)                                                          |
| Text input          | Included (`text-input`, which also covers the textarea)                   |
| Time picker         | Included (`time-picker`): interactive in React, internal in styles        |
| Tooltip             | Included (`tooltip`): interactive in React, internal in styles            |
| Typography          | Foundation, not a component: tokens and the prose and list pages cover it |
| Validation          | Included (`validation`): interactive in React, internal in styles         |

## Examples from fixtures

A page either writes its one minimal example as a literal `html` code block,
or takes its examples from the component's HTML fixtures
([`fixtures/<slug>/`](../fixtures/README.md)) through placeholders. A page
with any placeholder is a converted page. Placeholders are HTML comments, so a
source page still renders cleanly on GitHub:

| Placeholder                 | Becomes                                                                                                                                                                                  |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `<!-- example: <state> -->` | The fixture `fixtures/<slug>/<state>.html` (styles) or the React example `fixtures/<slug>/<state>.jsx` (React)                                                                           |
| `<!-- examples -->`         | Every fixture in the folder, in file-name order, each under a `###` heading with its description                                                                                         |
| `<!-- css-files -->`        | The `@import` lines for `base.css`, the CSS modules the page's fixtures need and `utilities.css`, from `dist/css/manifest.json` (styles page only; the React page and Storybook omit it) |
| `<!-- variants -->`         | The Variants table (axis, value, class, what it is for), generated from the `variants` front matter on every target; the React page adds a React column (`width="2xs"`)                  |
| `<!-- accessibility -->`    | The Accessibility section, generated from the page's `accessibility` declaration on the styles page and in Storybook; nothing on the React page                                          |
| `<!-- package: styles -->`  | Content up to `<!-- /package -->` that only the styles page shows                                                                                                                        |
| `<!-- package: react -->`   | Content up to `<!-- /package -->` that only the React page shows, and the Storybook page (labelled "React (@pathableai/react) only") when the fixture folder has React examples          |

For example:

```md
## Example

<!-- package: styles -->

Load the stylesheet once in the application:

<!-- /package -->

<!-- example: inline -->

## States

<!-- examples -->
```

Rules:

- Put each placeholder on its own line at the top level of the page, with a
  blank line before and after it: not inside a list, a quote or a paragraph.
- A placeholder inside a code block is code, never expanded, as in the
  example above.
- A package block cannot hold another package block. Example placeholders
  may sit inside one.
- `<!-- css-files -->` takes no argument and goes at the top level, never
  inside a package block. Every page static and public in styles has it exactly once, after
  the whole-bundle import. A page of any other kind must not have it.
- `<!-- variants -->` takes no argument and goes at the top level, never
  inside a package block, in the `## Variants` section in place of a
  hand-written table. A page static and public in styles with variants has it exactly once;
  a page of any other kind must not have it. It must sit in the `## Variants`
  section, or the build fails. A section runs from the first `##` heading with
  exactly that text, outside code blocks, to the next `#` or `##` heading; a
  second heading with the same text starts no section. Write the rest of the
  section (the notes on how modifiers combine) by hand.
- `<!-- accessibility -->` takes no argument and goes at the top level, never
  inside a package block, as the last block of the `## Guarantees` section. A
  page static and public in styles with an `accessibility` declaration has it exactly once, and
  so does any other component page that declares one, after its `<!-- behaviour -->`
  marker; any other page must not have it. The section lists the claimed families with
  their criteria, the non-colour cues and the families not claimed. The
  `accessibility` declaration itself is removed from the front matter of the
  styles and React pages.
- Each state's description comes from the fixture's optional leading
  `<!-- description: … -->` comment. The example shows the rest of the fixture
  verbatim.
- The React page takes the React example `fixtures/<slug>/<state>.jsx`
  verbatim, in a `jsx` code block, in place of the HTML example; imports are
  not rewritten. The `.jsx` format is in
  [`fixtures/README.md`](../fixtures/README.md#react-examples).
- Any other HTML comment is left in the page as it is.

A converted page must show every fixture in its folder: use
`<!-- examples -->` in a **States** section.

**Coverage.** The React package covers a component when `fixtures/<slug>/`
holds at least one `.jsx` example. Only a covered component gets a React page,
and its page must be converted.

**Every state.** A covered folder needs a `<state>.jsx` for every
`<state>.html`, whether or not the page shows that state; the build fails and
names the `fixtures/<slug>/<state>.html` that has no `<state>.jsx`, with the
fixture harness's message (`checkReactCoverage`).

**Every official component.** Every page static and public in styles with a public React implementation has a React
page: the React build fails for an uncovered such page with the harness's
`checkOfficialFolder` message, and the fixture checks apply the same rule to
the folder. Folder listing, example files and both checks come from
`fixtures/` (the reader) and `harness/`, not a second copy.

The check above and the build fail on a placeholder that names a missing
fixture, and on a malformed package block.

### What the React page adds

The generated **Props** section goes immediately before `## Variants`: the
export (`` `TextInput` from `@pathableai/react` ``) and a table of the
declared `props` followed by one row per variant axis with its React prop, its
values and its default. A covered page with no `## Variants` heading fails.
The Variants table gains the React column. The React build then runs the props
check (`scripts/component-docs/react-props.mjs`), which compares the
declarations with the built type declarations of `@pathableai/react` and
fails on a declared export, prop or value the types do not export, and on a
public prop or value the page does not declare or bind. Inherited HTML
attributes and `never` props are not public props. It does nothing when no
covered page declares `react`. Each additional export, whether a group around
the main export or another public export that renders part of the examples, is
checked the same way, with no variant bindings, and the Props section lists it
after the main export's table with its own line and props table.

The React-only text is shared by every React page and lives in
`components/react/`, a subfolder, so it is not a component page:

- `guarantees.md`: the **React guarantees** block, inserted once at the end of
  the page's `## Guarantees` section (before the next level-one or level-two
  heading), on the React page only. A covered page with no `## Guarantees` section fails.
  A part between an `<!-- interactive -->` line and an `<!-- /interactive -->`
  line is kept, without those lines, only on a page whose React implementation
  is interactive, and dropped on every other page; a marker line with no partner
  fails the render.
- `styles-page.md`: a final `## Styles page` section, with `{{slug}}`
  replaced, naming the styles page by its path inside the styles package
  (`@pathableai/styles/components/<slug>.md`) and asking the reader to use the
  copy resolved from `@pathableai/react`.
- `class-name.md`: the prose of the generated **className** page,
  `references/class-name.md` beside (not inside) `references/components/`. The
  React build replaces its one `<!-- class-index -->` line with a table of
  every `pathable-*` class the rendered styles pages name, sorted by class:
  the React components whose rendered examples contain it (from the built
  examples, so changing an example changes the index) or whose page's
  [client-only](#client-only-states) fixtures contain it or, for a class
  neither contains, that the application applies it through `className`, and
  the styles page that documents it by its path inside the styles package
  (the page static and public in styles whose `styles-class` is the class or its block,
  otherwise every page naming it). A rendered class no styles page names, or an
  example that does not compile or render, fails the build
  (`components/render/class-name-page.ts` renders the page and
  `scripts/component-docs/class-name-page.mjs` gathers the examples). The one `<!-- utility-index -->`
  line, under a `## Utility classes` heading, becomes a second table: one row
  per pattern in each `kind: utility` page's `classes` (as declared, such as
  `bg-<token>`), with that page's path in the styles package, sorted, with no
  description. A covered folder with no rendered example also fails the build.
  The page is not committed.
- Links: a relative link to another page (`foo.md`, `./foo.md#anchor`), outside
  code blocks, stays a link when `foo` has a React page. Otherwise it becomes
  the link text followed by the page's path in the styles package, such as
  ``Color utilities (`@pathableai/styles/components/utilities-color.md#a`)``.

A page with no placeholder is copied to the styles package unchanged, byte for
byte. The styles build reads only the source pages and the fixtures, never the
React package.

## The Storybook page

The styles Storybook shows each page that has a fixture folder, and each
settings page, under the section of its kind (**Design tokens**,
**Utilities**, **Settings** or **Component pages**, in that order; `storySort`
in `apps/storybook/.storybook/preview.js`). A settings page is prose and
tables only, with no stories file. For the others, there is one live preview per example rendered with
`styles.css`, and the fixture's HTML shown verbatim beneath it. When the
fixture folder has React examples, each state's React example (its `.jsx`,
verbatim) follows its HTML under a label, as plain code blocks: there are no
tabs or switch, and React is never rendered live on such a page (a React-only
page is the exception, below). A folder with React examples
needs one for every fixture, or generation fails naming the missing `.jsx`.
Package blocks are labelled with their package; React blocks are shown only on
a page whose folder has React examples, and are left out otherwise, so a page
without React examples shows HTML and CSS only. The front matter is not shown. Each preview renders with a 1.25 rem gutter so
examples meet the gutter the pages ask consumers for. The previews are backed
by one story per fixture under `Component examples/<slug>`, hidden from the
sidebar, so the sidebar has no section for fixtures; the fixture checks ([HTML fixtures](../docs/testing/fixtures.md))
run axe on the same HTML. The pages
publish to GitHub Pages with the rest of the Storybook.

A **React-only page** (public and interactive in React, internal in styles) is the exception:
its examples are React examples. Its stories file is `<slug>.stories.tsx`, not
`.stories.ts`. Each named example (fixture state) is one story named exactly
after it (`all-collapsed`, the name the behaviour specification uses), whose
`render` mounts the example's JSX live with `react-dom` into the element it
returns, so the page shows the real, interactive `@pathableai/react`
component. The stories file keeps one React root per story and unmounts the
previous one before it mounts the story again. The code panel shows only that JSX (`componentDocs` carries `react`
and no `html`), under the label `React (@pathableai/react)`. The page's
variants table has no Class column, as on its React page. Directly after the
title and opening paragraph a one-line note names each declared package, in
`implementations` order, with its visibility and behaviour (for an internal
styles implementation, "so it has no public classes"); it names no class. The
`<!-- behaviour -->` marker is replaced by the generated Behaviour section
(the same text as the React page), which needs the page's behaviour
specification; generation fails when it is missing. The React page's front
matter also drops the variant values' internal `styles` bindings.

## Reading pages from code

Code outside this folder reads the pages, the entry point source and the React
sources only through the `@pathableai/component-pages` package. Its exports map
offers only the package root, so a deep import such as
`@pathableai/component-pages/pages/button.md` does not resolve. Declare the
workspace in the consumer's `package.json` as `"workspace:*"`. The package is
synchronous, reads no environment variable and exports:

- `readPages(dir?)`: every Markdown file directly in the pages folder (`dir`,
  by default this workspace's `pages/`), sorted by file name.
- `readPagesAt(ref, repoRoot)`: the same pages as git `ref` has them in
  `repoRoot`'s `components/pages/` folder.
- `parseFrontMatter(markdown)`: `{ data, body }`; throws when the front matter
  is missing, not valid YAML or not a mapping.
- `parseFrontMatterDocument(markdown)`: the front matter as a `yaml` document,
  which keeps comments.
- `readEntryPoint()`: the text of `entry-point.md`.
- `readReactSources()`: the `react/*.md` sources as `{ file name: text }`.

Each page record from `readPages` and `readPagesAt` has the same shape:
`{ file, slug, markdown, data, body }`. `markdown` has its line endings
normalised to `\n`, `data` is the front matter as a plain mapping and `body` is
the Markdown after it. Front matter and Markdown are parsed by
`@pathableai/tooling/markdown`.

Error policy, the same for a directory and a ref: the reader reads every page
and, when any has unreadable front matter (missing or not closed, not valid
YAML, or not a mapping), throws one error, `Cannot read the front matter of N
component page(s):`, followed by one indented `<file>: <problem>` line per
page.
`readPagesAt` throws an error naming the ref when the ref has no
`components/pages/` folder; it never returns an empty set for that.

Never reach into this folder by path from outside it, with a relative import,
a file URL or a path built from the repository root. ESLint rejects a
relative import into another workspace (`import-x/no-relative-packages`, see
[Workspaces](../README.md#workspaces)); an import by package name passes. The
workspace's tests run with `pnpm --filter @pathableai/component-pages test`.

## Rendering from code

The workspace also renders the pages. `renderTarget(target, inputs)` takes
plain data and returns the target's whole file map: file path relative to that
target's output folder to contents. The renderers it uses (`render`,
`shownStates`, `renderEntryPoint`, `releaseLinks`, `renderIndex`,
`renderClassNamePage` and the placeholder functions) are exported too. The
rendering code reads no file, environment variable or process state, and it
imports no other workspace.

The three targets are output formats:

- `styles`: `<file>.md` for each page, `SKILL.md` and `index.md`.
- `react`: `<slug>.md` for each covered page, `../class-name.md`,
  `../component-index.md` and `../../SKILL.md`.
- `storybook`: `<slug>.mdx` and `<slug>.stories.ts` (`<slug>.stories.tsx` for a React-only page).

The inputs are data: `pages`, `sources` (a Map of slug to `{ fixtures,
examples, cssFiles, problems }`), `covered` (slugs), `reactSources`,
`storybookBlocks` (the docs blocks module specifier, required for the
`storybook` target, so the workspace holds no Storybook path; `renderTarget`
throws without it, and a direct `render` call for that target must pass it),
`entryPoint` (without it, the styles `SKILL.md` and `index.md` and the react
`SKILL.md` and component index are not rendered), `versions`, `peerDependencies` and, for the react `className` page,
`renderedExamples`. The workspace never reads fixtures or writes output: the
generator in `scripts/component-docs/` gathers the inputs, runs the rules that
need the fixtures (the React coverage and official-folder rules, whose
problems arrive in `sources.problems`) and writes the files.

`renderTarget` throws one `ComponentDocsError`. The problems of every page, and
for the styles target of the entry point, are thrown together first. Each
page's problems start with `components/<file>:` and the entry point's with
`components/entry-point.md:`. For the react target the className page's problems
and then the entry point's are thrown only when the pages had none.

## Validating pages from code

The rules that decide a page's front matter from the page record alone are one
set of Effect Schemas in this workspace, `declaration.ts`, exported from the
package root. Code outside the folder calls these checks and keeps no copy of a rule.
A page is `{ file?, slug, data }`; `file` defaults to `<slug>.md`. Every check
is synchronous and returns problems shaped `{ file, message }`.
A message starts with the field path and says what is wrong; the caller adds
the prefix its own output carries.

- `declarationProblems(page)`: every problem of a page, the parts below
  together.
- `fieldsProblems(page)`: the field set of the page's kind, the kind, the slug
  and the `uswds` fields.
- `guaranteesProblems(page)`: the shape, ids and number of guarantees.
- `variantProblems(page, { depth })`: the shape of each variant axis and value
  and the form of the styles bindings. `depth: 'render'` reports only the shape
  of each value that the component docs render reads.
- `reactProblems(page, { required })`: the `react` declaration and the React
  binding of each variant value. `required: true` is for a page the React
  package covers, which must declare `react` and bind every value; that
  coverage rule belongs to the caller.
- `accessibilityProblems(page, { depth, isSelector })`: the accessibility
  declaration. `depth: 'render'` reports only what keeps the docs render from
  crashing; `depth: 'presence'` reports only that a component static and public in styles must declare its
  claims. `isSelector(selector)` makes the validity of the `field-boundary`
  selector a rule when the caller has a DOM. Rules that read fixtures or the
  page's history are not in the schema.
- `isStylesBinding(styles, cls, value)`, `isUswdsKind(kind)`,
  `isVariant(axis)`, `isValue(entry)` and `isText(value)`: the predicates the
  schema's rules use, for a caller that needs the same decision.
- `FAMILIES`, `FAMILY_IDS` and `REGION_WIDTHS`: the closed list of
  accessibility families (id, name and criteria), their ids and the region
  widths. `areaId`, `regionList`, `regionWidths` and `distinctGroup` check an
  id and the lists a family declares: call `safeParse(value).success`.

Each caller runs the parts it needs. The component page check
(`check-component-pages.mjs`) runs the page-only rules through `pageProblems`,
`frontMatterProblems` and the async `linkProblems` ([Checking pages](#checking-pages)), the CSS checks
of the variants, and the `presence` depth of `accessibilityProblems` for every
page. The docs
renderer runs `variantProblems` and `accessibilityProblems` at the `render`
depth and `reactProblems`, with `required` for a covered page. The claims check
runs `accessibilityProblems` with `isSelector` and at the `presence` depth, then
its own rules on the fixtures.

## Checking pages

`pnpm --filter @pathableai/component-pages check` runs every page-only rule
over every page, prints each problem as `<file>: <message>` and exits 1 when
there is one. It also exits 1, with a message and no count of pages, when the
pages folder or a page's front matter cannot be read. It needs no build and
reads nothing but the pages folder. It is an Effect program,
`scripts/check.ts`, that reads the folder through its `PagesFolder` service
(`pages-folder.ts`).

A rule is page-only when the page record alone decides it: it reads no CSS or
SCSS, fixture, React source, build output, rendered output or git history.
The package exports the rules as three checks, each returning problems shaped
`{ file, message }`:

- `pageProblems(pages)`: for each page, the problems of its front matter; when
  it has none, the body rules and, for a page static and public in styles, the variant rules
  (`variantProblems`). A page whose front matter has problems has those
  reported and its body rules skipped.
- `frontMatterProblems(page)`: the front matter problems alone. They are the
  declaration schema (`fieldsProblems`, `reactProblems` for a page with a React implementation and
  `guaranteesProblems`), the claim that YAML cuts short where a space is
  followed by `#` and the rule that a page starts with no byte order mark.
- `linkProblems(pages)`: async, and separate from `pageProblems`, which stays
  synchronous. Every relative link in a page must resolve to another page and
  every `#anchor` to a heading in its target, which
  `remark-validate-links` decides under `unified-engine` over the pages held in
  memory; a link, image or definition whose target resolves outside the pages folder
  fails; external links are not checked. A page whose front matter has problems
  has no link problems reported, and still counts as a link target.

The body rules are markdownlint custom rules (`page-rules.ts`), run through
markdownlint's library API on the text the styles page shows, so headings,
sections and code blocks come from its Markdown parser. They are the title and
the summary paragraph under it, the sections of the kind and their order, the
first section of a settings page, the `## States` placeholder of a utility or
token page, exactly one html example, no custom property named in prose and
the example, fixture and custom property rules of a settings page. A page
cannot switch them off with a markdownlint comment. A component page whose styles
implementation is not static and public has the
sections `INTERACTIVE_SECTIONS` lists, and exactly one `<!-- behaviour -->`
exactly when some package is interactive; the example and variant rules do not
apply to it. The front matter rules reject `implementations` on a page that is
not a component page and require a well-formed one on a component page. When a page's placeholders
or package blocks are malformed, each malformed block is reported as a problem
and the body rules are skipped. The claim
rules read the front matter as a YAML document. `REQUIRED_SECTIONS`,
`UTILITY_SECTIONS`, `TOKEN_SECTIONS`, `SETTINGS_SECTIONS` and
`SETTINGS_VALUES_SECTION` are the section lists the rules use.

`behaviourFileProblems(pages, dir)` is the one rule here that reads the file
system: a page interactive in any package needs `<slug>.feature` beside it. It is exported
beside the page-only rules and run by the same check.
`behaviourSpecificationPaths(pages, dir)` is the one place the path rule is
written: it returns `{ page, path }` for each page interactive anywhere, and the
behaviour harness reads the specifications through it. The agreement of
`implementations` with the `internal` folders reads source folders, so it stays
in the styles component page check.

These rules stay with their owners, not here: the CSS and rendered-output
rules, the utility citations, the entry point check and the executed-records
stage stay in the styles component page check, which runs `pageProblems` and
`linkProblems` too and adds its own prefix; rendering reports unresolved fixtures; the accessibility declaration is checked by
`accessibilityProblems` and the claims check.
