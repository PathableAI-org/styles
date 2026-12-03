# Accessibility claims

A static component page can declare the accessibility claims it makes, and the
claims runner decides each one in a browser. This document owns the list of
claim families, the declaration format, the checks and the commands. Component
pages show consumers the claims and the criteria they trace to, not how they
are checked.

## Standing rules

- Every claim is decided by an automated check and traces to a criterion.
- An indeterminate result is never a pass. It fails the run.
- No exception, allowlist or suppression is used to reach a pass.
- Declaring claims enrolls a component. A declaration present on the base
  branch cannot be removed, and a family claimed there cannot be dropped or
  marked not applicable.

## Families

The list is closed. A declaration names every family exactly once, either
claimed or marked not applicable.

| Id                  | Family                           | Criterion                                                                 | Checker |
| ------------------- | -------------------------------- | ------------------------------------------------------------------------- | ------- |
| `text-contrast`     | Text contrast                    | WCAG 2.2 1.4.3                                                            | later   |
| `non-text-contrast` | Non-text contrast                | WCAG 2.2 1.4.11                                                           | later   |
| `colour-alone`      | State not shown by colour alone  | WCAG 2.2 1.4.1                                                            | later   |
| `focus-visible`     | Focus visible                    | WCAG 2.2 2.4.7, 2.4.11, 1.4.11                                            | later   |
| `keyboard`          | Keyboard reach and focus order   | WCAG 2.2 2.1.1, 2.4.3                                                     | yes     |
| `name-role-state`   | Name, role, state, relationships | WCAG 2.2 4.1.2, 1.3.1                                                     | yes     |
| `target-size`       | Target size (24 px)              | WCAG 2.2 2.5.8                                                            | yes     |
| `reflow`            | Reflow                           | WCAG 2.2 1.4.10                                                           | yes     |
| `text-resize`       | Text resize                      | WCAG 2.2 1.4.4 and the PathAble criterion of no sideways scroll at 375 px | yes     |
| `text-spacing`      | Text spacing                     | WCAG 2.2 1.4.12                                                           | yes     |
| `forced-colours`    | Forced colours                   | PathAble criterion                                                        | later   |
| `reduced-motion`    | Reduced motion                   | PathAble criterion                                                        | later   |

The six families marked "later" (`text-contrast`, `non-text-contrast`,
`colour-alone`, `focus-visible`, `forced-colours` and `reduced-motion`) are
checked from rendered pixels in
[#958](https://github.com/PathableAI-org/styles/issues/958). Until a checker
lands, a claim of one is reported `indeterminate` with the checker id
`<family>/no-checker`, which fails the run. It is never a pass. A family a
component does not need is marked not applicable with a reason instead.

## Conditions

Each check runs under conditions, and the runner confirms inside the page that
each took effect. A condition that did not take effect makes its results
`indeterminate`, never a pass.

| Condition                                           | What it sets                                             | How it is confirmed                                                              |
| --------------------------------------------------- | -------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `width-1280`, `width-375`, `width-320`              | Viewport width, with a height of 800 px                  | `innerWidth` equals the width                                                    |
| `text-200-width-1280`, `text-200-width-375`         | Chromium's standard font size doubled to 32 px           | The root element's computed font size is 32px; a fixture that pins it fails      |
| `text-spacing-width-1280`, `text-spacing-width-375` | The WCAG 1.4.12 line, letter, word and paragraph spacing | Every element in scope with its own text has the computed spacing, within 0.5 px |

A selector that matches no element in the rendered fixture also makes its
results indeterminate. "Rest" below means no hover and no focus.

## Structural families

The scope of a case is the whole fixture, or for a state (see
[Declaration](#declaration)) its element and descendants. An interactive
element is an `a[href]`, `button`, `input` (not hidden), `select`, `textarea`
or `summary`, a `tabindex` other than -1, an editable `contenteditable`, or an
element with a widget role. Disabled, inert and unrendered elements are left
out.

### Name, role, state and relationships

Runs at 1280 px and 375 px, at rest. It passes when both checks pass.

- `name-role-state/axe`: axe-core with the `wcag412` and `wcag131` tags and the
  harness's disabled rules finds no violation. An axe incomplete result is
  indeterminate.
- `name-role-state/references`: every `for`, `aria-labelledby`,
  `aria-describedby`, `aria-controls`, `aria-owns`, `aria-activedescendant`,
  `aria-details`, `aria-errormessage`, `headers` and `list` reference names an
  element in the page.

### Keyboard reach and focus order

Runs at 1280 px and 375 px. The runner presses Tab from the start of the page
and records each element that takes focus inside the fixture, until focus
leaves it or comes back to a recorded element. A scroll container that Chromium
makes a Tab stop counts as a focus stop.

- `keyboard/reach`: every interactive element in scope is a focus stop. A radio
  button counts as reached when any radio of its group (same name and form) is
  a focus stop, as the browser's own arrow key navigation then reaches it.
- `keyboard/order`: the focus stops in scope follow the declared `focus-order`
  (same length, each selector matching the stop at that position), or document
  order when none is declared.
- `keyboard/visible-when-focused`: each focus stop in scope has a box wider and
  taller than 1 px, inside the viewport, with the element or a descendant at
  its centre. For an element that has no such box, such as an off-screen native
  input, one of its labels stands in for it.

### Target size

Runs at 1280 px and 375 px, at rest. Check `target-size/minimum`: each
interactive element in scope has a box of at least 24 by 24 px, or passes the
spacing exception. The box is the element's own, or the largest of its labels'
boxes when larger, so a label can supply the size of an off-screen input. The
spacing exception holds when a 24 px circle on the element's centre meets no
other target and no other undersized target. An inline link inside a sentence
of other text passes.

### Reflow

Runs at 320 px, at rest. Check `reflow/page-scroll`: the page does not scroll
sideways. Content that scrolls inside its own container does not widen the
page, so two-dimensional content passes by scrolling in a container. The
detail names the widest elements outside any container.

### Text resize

Runs at 200% text, at 1280 px and 375 px. Checks:

- `text-resize/page-scroll` (375 px only): the page does not scroll sideways.
- `text-resize/clipped`: no element that hides overflow loses text, meaning its
  content is no more than 1 px larger than its box. Elements of 1 by 1 px or
  smaller, such as visually hidden text, are skipped.
- `text-resize/overlap`: no text of one element overlaps text of another by
  more than 1 px in both directions, unless one contains the other.

### Text spacing

Runs under the text spacing condition, at 1280 px and 375 px. Checks
`text-spacing/clipped` and `text-spacing/overlap` apply the two text rules
above.

## Declaration

A static page declares claims in an optional `accessibility` front matter
field. No other kind of page may. The example below is one page's declaration.

```yaml
accessibility:
  states:
    - id: current-step
      fixture: default
      selector: '.pathable-step-indicator__segment--current'
  regions:
    - id: check-mark
      fixture: checked
      selector: '.pathable-checkbox__label'
  families:
    name-role-state:
      cases: [default, checked, current-step]
    keyboard:
      cases: [default]
      focus-order:
        default: ['#first', '#second']
    colour-alone:
      cases: [checked]
      cues:
        checked: A check mark inside the box.
    reflow:
      cases: [default]
    text-contrast:
      not-applicable: The component draws no text.
    # ... every other family in the closed list
```

- `states` (optional) name a state held by one element of a fixture. The
  `fixture` must exist as `fixtures/<slug>/<fixture>.html` and the `selector`
  must match exactly one element in it. A case that names a state is checked
  only on that element and its descendants.
- `regions` (optional) name areas the later pixel checks measure. They have the
  same fields and rules as states, and no family refers to one yet.
- `families` (required) holds every family of the closed list once. An entry is
  either a claim with `cases`, or `not-applicable` with a reason.

### Validation

The component page check and the runner share one validator
(`fixtures/harness/claims-declaration.mjs`); the runner fails before running
anything when it reports an error. A declaration is an error when:

- the page is not `kind: static`, or `accessibility` is not a mapping;
- it has a key other than `states`, `regions` and `families`, or lacks
  `families`;
- `families` names a family outside the closed list, omits one, or an entry has
  a key other than `cases`, `not-applicable`, `focus-order` or `cues`;
- an entry has both `cases` and `not-applicable`, or its `not-applicable`
  reason is empty or only whitespace;
- `reflow` is marked not applicable at all, for any reason: every fixture
  renders in a page that must not scroll sideways at 320 px, and
  two-dimensional content scrolls inside its own container;
- `cases` is not a non-empty list, or a case names neither a fixture of the
  component nor a declared state (a region id is not a case);
- a state or region has an id that is not kebab-case, repeats another id of
  `states` or `regions`, or equals a fixture name;
- a state or region has an unknown key, a missing fixture, or a selector that
  is empty, invalid or matches zero or several elements in that fixture;
- `focus-order` is on a family other than `keyboard`, names a case not in the
  family's `cases`, or gives an empty list or a selector that is not text;
- `cues` is on a family other than `colour-alone`, or a claimed `colour-alone`
  lacks a non-empty cue for every case, or has a cue for a name that is not a
  case.

## Results and report

Each row of a run has a component, fixture, state, condition, family, checker,
result and detail. The result is one of:

- `pass`: the check ran and found nothing.
- `violation`: the check found a fault; the detail names the element.
- `indeterminate`: the check could not decide, because a condition did not
  take effect, axe was incomplete, or the family has no checker yet. It fails
  the run.
- `not-applicable`: the family is marked not applicable; the detail is the
  reason. It never fails the run.
- `not-enrolled`: the page declares no claims. It never fails the run.

The run exits 1 on any declaration error, removed declaration, violation or
indeterminate result. It prints one line to stderr for each, a summary line to
stdout, and a Markdown summary to the job summary in CI. It writes a JSON
report to `fixtures/.cache/claims-report.json`, or to the path in
`FIXTURES_CLAIMS_REPORT`, holding the tool versions (`tools`), the
`conditions`, the `base`, the `targets`, the `declarationErrors`, the `removed`
declarations and the `results`.

## Running the checks

Build the styles first, from the repository root:

```sh
pnpm --filter @pathableai/styles build
pnpm --filter @pathableai/fixtures test:claims
pnpm --filter @pathableai/fixtures check:claims --base origin/main
```

`test:claims` runs the runner's own tests. `check:claims` takes optional
targets before or after `--base`:

| Run              | Command                                                               |
| ---------------- | --------------------------------------------------------------------- |
| One fixture      | `pnpm --filter @pathableai/fixtures check:claims <slug>/<fixture>`    |
| One component    | `pnpm --filter @pathableai/fixtures check:claims <slug>`              |
| The enrolled set | `pnpm --filter @pathableai/fixtures check:claims`                     |
| Base comparison  | add `--base origin/main` (CI uses `origin/<the pull request's base>`) |

Without a target it covers every static page: enrolled ones are checked and the
others reported not enrolled. Without `--base`, no declaration is compared and
the output says so; a full history (not a shallow clone) is needed for it. An
unknown component or fixture is an error. CI runs the same commands in the
`accessibility-claims` job of `ci-full.yml`; see
[Git workflow](../engineering/git-workflow.md#ci-checks).

Tests read pages from the folder in `CLAIMS_COMPONENTS_ROOT` and fixtures from
`FIXTURES_ROOT` when set.

## Enrolling a component

1. Add the `accessibility` field to the static page's front matter, with every
   family claimed or marked not applicable, and any `states` the claims need.
2. Run `check:claims <slug>` and read each violation and indeterminate result.
3. Fix the cause in the CSS or the fixture's markup, as the page and fixtures
   are the specification. Do not narrow the declaration, add an exception or
   mark a family not applicable to get a pass.
4. Run `check:claims --base origin/main` and the component page checks, then
   open the pull request. CI requires the `accessibility-claims` job through
   `CI result`.
