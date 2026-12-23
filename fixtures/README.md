# HTML fixtures

Canonical HTML for each static `@pathableai/styles` component, one file per
state. A fixture is the reference markup a consuming application copies, so it
shows classes, structure and ARIA exactly as a well-built client application
should write them. The same fixture bytes provide the copyable snippet and
rendered example in the human product documentation, the HTML example in the
version-matched styles consumer agent guidance, and the input to the HTML,
accessibility and compiled-CSS contract checks. Do not maintain a second copy
for either documentation audience.

The retained `@pathableai/react` components are paired with the fixtures by
[React examples](#react-examples), and the existing generator may require a
mechanical React example update even though React is not a current refactor
target. A converted component page takes its examples from the fixtures; see
[`components/README.md`](../components/README.md).

How the checks run, locally and in CI, is in
[docs/testing/fixtures.md](../docs/testing/fixtures.md).

## React examples

A fixture may be paired with a React example: `fixtures/<folder>/<state>.jsx`
beside `<state>.html`, with the same state name. The example is what a
consumer writes with `@pathableai/react` to get the fixture's markup. It is
named imports from `@pathableai/react` followed by one JSX expression, in
plain JSX (a fragment for several roots):

```jsx
import { Alert } from '@pathableai/react'

;<Alert heading="Saved">
  <p>Hi</p>
</Alert>
```

Prettier writes the expression statement with a leading semicolon because the
repository formats without semicolons; the contract check accepts it, with or
without. The checks parse each example with the TypeScript compiler. The reader fails
an example when no `<state>.html` fixture of the same name sits beside it. The
checks fail when:

- the file does not parse, or holds anything but imports followed by one JSX
  expression: another statement, an export, a second expression, a
  declaration or TypeScript syntax (types, `as`, `satisfies`, `!`);
- an import is not a named import from `@pathableai/react`: no other module,
  no default, namespace, side-effect-only or `import type`, no `type`
  specifier (`{ A as B }` is allowed and checks `A`);
- an imported name is not a public value export of `@pathableai/react`, read
  from its built types entry (`pnpm --filter @pathableai/react build` first);
- the folder has any React example but an HTML fixture has none, unless its
  page declares that state client-only (below). A folder that is not an
  official component folder and has no React example is not checked.

A state that only the client part reaches after hydration has no server render
for an example to match. A component page the React package covers may name
such states in an optional `client-only` list in its `react` front matter
([component pages](../components/README.md)), and such a state then has
`<state>.html` with no `<state>.jsx`. The checks also fail a declared state
with no `<state>.html` fixture and a declared state that has a `<state>.jsx`
example. The React docs generator and the parity checks skip a declared
fixture; the styles page, styles stories, styles checks, accessibility claims
check and markup contract still read it. A React-only page shows every example
live, so it may declare none.

The harness contract check (`harness/contract.mjs`) and the docs generator run
the coverage and declaration rules; this workspace's `check` reads no page, so
it does not.

Every official component folder (a page static and public in styles with a public React implementation) needs React
examples. The parity check renders each example and compares it with the
fixture ([the parity check](../docs/testing/fixtures.md#the-parity-check)).

## Layout

```text
fixtures/
  .htmlvalidate.json      html-validate configuration
  checks/                 the reader (checks/reader.mjs), the data checks and their tests (the only non-component folder)
  <component-slug>/       one folder per component page
    <state>.html          one fixture per state
    <state>.jsx           optional React example for a state
```

- A component folder's name is the slug of a page in
  [`components/`](../components/), such as
  `button` for `button.md`. `checks/` is the only other folder
  allowed. The same holds for the other kinds of page: `utilities-<uswds slug>`
  for a utility page (`utilities-margin-and-padding`) and `tokens-<uswds path>`
  for a token page (`tokens-spacing-units`), which show unprefixed USWDS
  classes such as `margin-x-2` or `bg-primary` rather than `pathable-*`
  classes; the package has no `pathable-` utility classes. The contract check
  fails a `pathable-` class in `dist/utilities.css` that no page declares, reads the other `pathable-*` classes
  against the stylesheet and checks only the
  variants of a component page, so a utility or token folder owes no modifier
  fixtures; the component-page check still requires every class in its
  examples to be in the compiled CSS. On Storybook each fixture backs a preview on
  its page, through a story under `Component examples/<slug>` that is hidden
  from the sidebar; the page itself is under **Utilities** or
  **Design tokens**.
- Every non-default variant in the page's front matter has at least one
  fixture that uses its modifier class, the value's `styles` binding.
- A component folder holds only `<state>.html` fixtures and `<state>.jsx`
  React examples: no subfolders and no other files, which the checks would otherwise skip. The reader
  fails anything else.
- Name a file after the state it shows, in kebab case: `flat.html`,
  `compact.html`, `no-actions.html`. The reader requires
  `^[a-z][a-z0-9]*(-[a-z0-9]+)*\.html$`: lower-case letters and digits,
  starting with a letter, with single hyphens between words.

## Reading fixtures from code

Code reads the fixtures only through `readFixtures` from `@pathableai/fixtures`,
never by a path into this folder. The package exports nothing else for the
fixtures themselves.

```js
import { readFixtures } from '@pathableai/fixtures'

const records = readFixtures() // or readFixtures(dir, { folders: ['button'] })
```

`readFixtures(dir, { folders })` is synchronous. `dir` defaults to this
folder. `folders` limits the read to the named component folders. It returns
one record per component folder, sorted by folder name:

```js
{
  folder: 'button',
  fixtures: Map { 'flat' => { file: 'button/flat.html', description, html, source } },
  examples: Map { 'flat' => { file: 'button/flat.jsx', source } },
}
```

- `fixtures` and `examples` are Maps from state name to record, in sorted
  order.
- `file` is a label such as `button/flat.html`, not a path to open.
- `source` is the whole file. `html` is the markup after the description
  comment, byte for byte. `description` is the comment's text with whitespace
  collapsed, or `undefined` when there is no comment.

The reader checks the layout, the file names, the pairing of each example with
a fixture and the description comment. When any file is malformed it throws one
`Error`, `Cannot read N fixture(s):`, followed by one line per problem, so a
caller never sees a partial result. A folder named in `folders` that does not
exist is one of the problems. The reader reads no environment variable.

## Writing a fixture

- An HTML fragment, not a document: no `<html>`, `<head>` or `<body>`. The
  harness injects it into a `<main>` on a page that links only the CSS modules
  the fixture needs (`dist/css/*.css`), not the full `styles.css`.
- Optionally start with one `<!-- description: … -->` comment: a sentence or
  two saying what the state shows. The component page prints it above the
  state's example; it is not part of the markup shown. Nothing else comes
  before the markup.
- Formatted by Prettier (`pnpm format`).
- Only markup the component page describes, plus what the page says the
  consumer owns. No demo-only wrappers, layout boxes or headings that are
  there only to frame the example.
- No `html-validate-*` directive comments. The check rejects them; fix the
  markup, or ask a person if a rule seems wrong.
- No `style` attributes. Where the page asks the consumer to adjust something,
  use a documented class, such as `margin-0`.
- Literal IDs, unique within the fixture and prefixed with the folder and
  state where they could clash, such as `activity-grouped-today`. No generated
  or placeholder IDs.
- Realistic text: names, dates and titles a real application would show, not
  "Lorem ipsum" or "Item 1".
- Prefer native elements to ARIA roles. html-validate's `prefer-native-element`
  and `no-redundant-role` rules enforce this, so a list is a `<ul>` with `<li>`
  items, not a `<div role="list">`. The one allowed redundant role is
  `role="list"` on a `<ul>`; see ARIA rule 2. The one role allowed where a
  native element exists is `listbox`, for the list of a combo box.

## ARIA rules

Fixtures model what a client application should write, so ARIA in them is held
to these rules:

1. **Every `aria-*` attribute and `role` traces to a source**: a consumer
   responsibility in the component page ("The consumer owns" or Composition),
   or a standard WAI-ARIA or WCAG requirement. No redundant or speculative
   ARIA: no role that repeats an element's native semantics (except the
   `role="list"` in rule 2), and no `aria-label` that replaces visible text.
2. **Lists that hold rows are lists with a name.** Use `<ul role="list">` and
   `<li>`. The `role="list"` repeats the `<ul>` element's native role on
   purpose: WebKit (Safari with VoiceOver) exposes a `<ul>` whose items draw
   no list marker as a plain group, and rows styled as flex boxes have no
   marker, so the explicit role keeps the list and its
   item count announced. The `<li>` keeps its native `listitem` role with no
   attribute. Give each list an accessible name:
   - a standalone list gets `aria-label` with meaningful text, such as
     `aria-label="Recent activity"`;
   - a list under a visible heading gets `aria-labelledby` pointing at that
     heading's `id`;
   - an outer container that only groups headings and nested lists takes no
     role.
3. **Decorative marks are hidden; their meaning is in text.** A status mark
   is `aria-hidden="true"`, and the visible status text is always present.
   Colour or shape is never the only cue.
4. **Repeated actions have unique accessible names.** Every fixture uses one
   pattern: the visible label, followed by hidden context in a
   `pathable-sr-only` span that names the row, with the space inside the span:

   ```html
   <button type="button" class="pathable-button pathable-button--outline">
     View<span class="pathable-sr-only"> Intake assessment</span>
   </button>
   ```

   The accessible name, "View Intake assessment", begins with the visible text,
   as WCAG 2.5.3 (Label in Name) requires, and tells "View" in one row from
   "View" in the next. This is the pattern
   the `pathable-sr-only` class exists for. Do not
   use `aria-describedby` for this: a description does not make the name
   unique. Do not use `aria-label` on these buttons.

5. **Buttons have `type="button"`** unless they submit a form.
6. **Every `aria-labelledby` and `aria-describedby` reference resolves** to an
   element in the same fixture.
7. **Nothing focusable is inside `aria-hidden`.**
8. **Live regions and other state ARIA only when the page asks.** An empty
   state is plain text unless the component page says otherwise. Announcing
   that a list became empty, for example with `role="status"`, is a client
   decision that depends on how the content changes, so no fixture models it.

## The checks

The data workspace has two scripts, run from `fixtures/` or with
`pnpm --filter @pathableai/fixtures`. They need no build. The checks that need
the built stylesheet, a browser, the component pages or `@pathableai/react`
belong to [`@pathableai/harness`](../harness/); its commands are in
[docs/testing/fixtures.md](../docs/testing/fixtures.md#the-checks). Each check
takes a list of component folders and defaults to all of them. The contract,
axe and modules checks need the built stylesheet:
`pnpm --filter @pathableai/styles build`.

The CSS modules in `dist/css/` are slices of `dist/styles.css`, not separate
compiles: `build-css-modules.mjs` compiles the components layer once, splits
it at the statements of `pathable-all.scss` and checks the slices equal the
bundle's rules. There is one module per wrapper, plus `shared-input` and
`shared-alert` for the USWDS rules several wrappers extend (`icon` holds the
USWDS icon rules), `shared-form-control` and `shared-form-control-box` for the
form-control rules USWDS emits first in `button` that style other modules'
markup, `base` and `utilities`. A module page loads modules in
manifest order, each with the modules it requires, so it holds a subset of the
bundle's rules in bundle order.

| Script                                                    | What it checks                                                                                                                                                                                                                                                                              |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm --filter @pathableai/fixtures check`                | every fixture read through `readFixtures`, html-validate with the `html-validate:recommended` and `html-validate:a11y` presets ([`checks/html.mjs`](checks/html.mjs)), and the React example format and coverage rules ([`checks/react-examples.mjs`](checks/react-examples.mjs))           |
| `pnpm --filter @pathableai/fixtures test`                 | the data workspace's unit tests                                                                                                                                                                                                                                                             |
| `pnpm --filter @pathableai/harness check:contract`        | each folder is a page slug, every `pathable-*` class is in the `classes` of a module in `dist/css/manifest.json`, every non-default variant has a fixture using its modifier, and examples import public exports of `@pathableai/react` ([`harness/contract.mjs`](../harness/contract.mjs)) |
| `pnpm --filter @pathableai/harness check:axe`             | axe in Chromium at a desktop and a phone viewport; writes `harness/.cache/axe-report.json` ([`harness/axe.mjs`](../harness/axe.mjs))                                                                                                                                                        |
| `pnpm --filter @pathableai/harness check:modules`         | the computed styles of every element match between a page with `styles.css` and a page with the fixture's modules ([`harness/modules-check.mjs`](../harness/modules-check.mjs))                                                                                                             |
| `pnpm --filter @pathableai/harness check:dark-background` | every fixture inside `pathable-dark-background`, axe's `color-contrast` rule only; fails on a finding not in `RECORDED_FINDINGS` ([`harness/dark-background.mjs`](../harness/dark-background.mjs))                                                                                          |
| `pnpm --filter @pathableai/harness check`                 | the four harness checks above                                                                                                                                                                                                                                                               |
| `pnpm --filter @pathableai/harness test`                  | the harness's unit tests, and integration tests that run each check on markup that must fail (needs the styles build)                                                                                                                                                                       |

### html-validate configuration

[`.htmlvalidate.json`](.htmlvalidate.json) extends both presets, turns no rule
off, turns one on and narrows three:

- `no-missing-references` is not in either preset. It fails an
  `aria-labelledby`, `aria-describedby` or other ID reference that names no
  element in the fixture, which ARIA rule 6 requires and axe does not catch.
- `no-redundant-role` excludes the `list` role only, so `<ul role="list">`
  passes while every other redundant role, `<li role="listitem">` included,
  still fails. The reason is WebKit's handling of lists without markers
  (ARIA rule 2). A maintainer chose this in pull request #593.
- `void-style` is set to `selfclose`, so `<input />` and `<img />` pass and the
  bare `<input>` fails. Prettier writes void elements self-closed, with no
  option to omit the slash, and lint-staged and `pnpm lint` enforce Prettier on
  `fixtures/**/*.html`, so the two tools now agree. A maintainer chose this in
  pull request #607.
- `prefer-native-element` excludes the `listbox` role only, so the list of a
  combo box can be a `<ul role="listbox">`, which the WAI-ARIA combobox pattern
  needs and a native `<select>` cannot replace. Every other role that has a
  native element still fails. A maintainer chose this for the combo box
  (issue #1194), as the pull request that closes it records.

html-validate is pinned to 11.4.0, the newest release whose `engines` covers
the repository's Node range (`^24.0.0 || >=26.0.0`); from 11.5.0 it needs
Node 24.8 or later. Raise it only together with the repository's Node minimum.

The data check loads this file explicitly, so a missing or moved configuration
fails the check instead of validating with no rules, and it rejects inline
`html-validate-*` directive comments, which would turn rules off inside one
fixture (`fixtures-no-directives`).

`no-inline-style` stays on. Rules that only make sense for a whole document,
such as `missing-doctype` or the initial heading rank, do not fire on these
fragments today, so none is turned off. If one ever has to be, turn off only a
rule that applies to whole documents, and add it here with the reason.

### axe configuration

Any violation fails, and so does any **incomplete** result: a rule axe ran
but could not decide, such as colour contrast over a gradient, which needs a
person to look. The harness has no exceptions mechanism and no allowlist; the
only exception is in CI, where the `fixtures-axe` job of CI Full runs axe on
every folder except those listed in `AXE_DEFERRED_FOLDERS` in
`.github/workflows/ci-full.yml`, each with a maintainer's acceptance and a
tracking issue; it currently lists no folder ([fixtures in CI](../docs/testing/fixtures.md#in-ci)). Each
violation and incomplete result is printed with its nodes, and in GitHub
Actions it is also listed in the job summary. Only these page-level
rules are off, because a fixture is a fragment of a page, not a page:

| Rule                   | Why it is off for a fragment                                                                         |
| ---------------------- | ---------------------------------------------------------------------------------------------------- |
| `region`               | Asks that all content sit in a landmark; the page around the component owns its landmarks.           |
| `landmark-one-main`    | Asks that the page have one `<main>`; that is the application page's job, not the component's.       |
| `page-has-heading-one` | Asks that the page have an `<h1>`; a component fragment does not carry the page's top-level heading. |

Each fixture runs at 1280 px and 375 px wide, so parts shown only at one
width, such as the activity row's trailing actions on narrow screens, are
checked.

The same run adds one check of its own, reported in the JSON report as
`fixtures-unique-control-name`: it reads the fixture's accessibility tree
(Chromium's computed accessible names, through the DevTools protocol) and fails when two buttons or two links share an
accessible name, which holds ARIA rule 4. axe has no rule for it.

## What the checks do not catch

- **An `aria-label` that only repeats or replaces visible text** (rule 1), or
  ARIA a page does not call for. Review it.
- **A list without a name.** Neither tool requires a list to have an
  accessible name, so rule 2 is held by review; a dangling `aria-labelledby`
  is caught by `no-missing-references`.
- **Actions whose names are unique but do not start with the visible text**
  (WCAG 2.5.3). axe's rule for this is experimental and does not run, so
  review names against rule 4.
