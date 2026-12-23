# Validation (#1184), draft notes

Approved by the maintainer on 2026-12-23 as recommended in the #1582 gap list.

## Summary

Validation becomes an interactive component, internal in styles and public
in React. Its defining behaviour: a text field with a checklist of
requirements (each a pattern the value must match) marks each requirement met
or not met as the user types, by a check mark (`pathable-validation__item--checked`)
and by visually hidden text inside the item ("status complete" or "status
incomplete", USWDS's default wording), and a status region (`role="status"`,
`aria-atomic`, named from the checklist heading) sums up the checklist after
typing (the approved S15 waits for it). Before hydration the server renders the
field and a plain list of the requirements, with no state text. The draft has
6 scenarios and 1 invariant over one example, `default` ("Access code", at
least one uppercase letter and at least one number), and governs
`react-validation` and `react-validation-controlled` (the value is the
controllable state). It uses five approved new steps: S1, S2, S3, S15 and
S16. Under C3 (approved), it uses its own classes
`pathable-validation__checklist`, `pathable-validation__item` and
`pathable-validation__item--checked`, and no borrowed checklist classes and no
alert validation modifier.

## Deviations from USWDS and the WAI-ARIA Authoring Practices

The APG has no validation-checklist pattern. Recorded in the feature:

- **State as hidden text inside each item**, where USWDS sets an
  `aria-label` on the `li` that replaces its name. Keeps the requirement's
  own wording in the name, needs no `aria-label` on a list item, and makes
  the state readable by the new list step.
- **The field keeps its hint**, where USWDS overwrites the field's
  `aria-describedby` with the status region's id. The status region is not
  referenced from the field at all, because it is already a live region and
  would otherwise be read again as the field's description.
- **Plain list before hydration**, state text only after it: without
  JavaScript a stated "status incomplete" would stay wrong after typing.
- **The status region is checked for the text it comes to say** (S15),
  allowing USWDS's 1 s debounce (as for character count). The bound S15
  waits for is in the step's meaning, not in the specification's wording.
- **The status region is named** from the checklist heading, where USWDS
  leaves it unnamed.

Not deviations: the input keeps `aria-controls` pointing at the checklist,
as USWDS sets it; the draft renders it on the server because it derives from
props, so hydration does not change it. Validation runs on every input, as
USWDS (which listens to `input` and `change`).

## Fixture states

| State        | Reached by                      | Client-only (#1576) | Notes                                                                                                                                                                       |
| ------------ | ------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `default`    | server render, before hydration | no                  | Info alert (`pathable-alert--info`, no validation modifier), heading, `ul.pathable-validation__checklist` of `pathable-validation__item` (`role="list"`, named by the heading), label, hint, field. React example; pre-hydration parity. |
| `checking`   | hydration                       | **yes**             | Each item gains `<span class="pathable-sr-only"> status incomplete</span>`; an empty, named `role="status"` region with `aria-atomic="true"` is added.                    |
| `partly-met` | typing "River"                  | **yes**             | First item `pathable-validation__item--checked` with "status complete"; the region holds the summary.                                                                    |

Open question: a `defaultValue` that already meets a requirement. The draft
assumes the server still renders the plain list and the checks appear only
after hydration. The state is derivable from props, so if the maintainer
prefers the server to render it, `checking` and `partly-met` become server
states with React examples, at the cost of state text that cannot update
without JavaScript.

All drafted fixtures pass html-validate and Prettier. html-validate accepts
the empty status `span` in `checking`; axe should be watched for it.

## New steps

All approved, with the wording of the #1582 gap list. Shared:
S1 `I type {string} into the {string} field`, S2 `I clear the {string} field`,
S3 `the {string} field has the value {string}` and
S15 `the {string} live region comes to say {string}` (meanings in
`text-input/notes.md` and `character-count/notes.md`). New here:

| # | Pattern | Kind | Meaning | Walk action? |
| --- | --- | --- | --- | --- |
| S16 | `the items of the {string} list read {string}` | assertion | The one element with the role `list`, not hidden from the accessibility tree, whose accessible name is exactly the first text is found. The text contents of its child list items, top to bottom, each with runs of whitespace collapsed to one space and trimmed (visually hidden text included), joined with ", ", are exactly the second text. It fails when no such list or several exist. Modelled on `the cells of the {string} column read {string}`. | n/a |

The list step keeps the "status complete" wording in the fixture and the
feature, where the consumer can change it, rather than in a step definition.

Existing steps reused: `the {example} example`,
`the {string} live region is empty`, `focus is not lost`.

## Walk

- **Alphabet:** Enter, Space, Tab, Shift+Tab: 4 actions. No new walk action.
- **Narrow width:** not needed.
- **Reached by the walk:** spaces typed into the field, which meet neither
  requirement; the walk sees the hydrated `checking` state and, after a
  space, the region's summary arriving (or not yet).
- **Covered only by scenarios:** every requirement being met or unmet.
- **Invariant gap:** only `focus is not lost`. An invariant that ties each
  item's check mark to its hidden text would need a step that reads a class,
  which no step does today (steps observe roles, names and ARIA); the markup
  contract and the fixture checks cover the class.
- **Cost:** 84 sequences, one example: about 1 to 1.5 minutes on the React
  targets, plus about a minute of scenarios (2 S15 steps).
  Roughly 2.5 minutes per target job.

## Markup-contract risks

- **Root and checklist classes need rules (C3, approved).**
  `pathable-validation` (the root, which USWDS does not have),
  `pathable-validation__checklist`, `pathable-validation__item` and
  `pathable-validation__item--checked` must all be in
  `dist/internal/validation.css`; the root must carry at least one rule so it
  is in the class list. The draft uses no class of the checklist module and
  no validation modifier on the alert (the public alert has none), so no
  class is borrowed from another module; the alert's own public classes
  (`pathable-alert`, `--info`, `__body`, `__heading`) are manifest classes.
  The #1184 pull request settles the final names.
- **Attribute names** the hydrated states add: `role` (also on the list),
  `aria-atomic`, `aria-labelledby`; all in the client-only fixtures.
  USWDS's `data-validation-status`, `data-validator`,
  `data-validate-<name>` and `data-validation-element` must not be rendered,
  as no fixture holds them.
- **No `style` attribute** is needed.

## Check output

Re-run on 2026-12-23, read-only, from `/home/user/styles`.

With the approved steps (S1 to S24 and the `element` and `outside` parameter
types) added to an in-memory copy of the registry
(`scratchpad/tools/check-proposed.mjs`), only the expected undeclared-target
errors remain: no step is undefined or ambiguous.

```text
validation.feature:1: @target:react-validation names no declared target
validation.feature:1: @target:react-validation-controlled names no declared target
```

Against the current registry alone,
`node packages/behaviour-harness/check.mjs validation.feature` reports 15
undefined steps (each one an approved new step) and 0 ambiguous:

```text
validation.feature:45: undefined step "the items of the "Access code requirements" list read "Use at least one uppercase letter status incomplete, Use at least one number status incomplete"": it matches no registry entry
validation.feature:50: undefined step "I type "R" into the "Access code" field": it matches no registry entry
validation.feature:51: undefined step "the items of the "Access code requirements" list read "Use at least one uppercase letter status complete, Use at least one number status incomplete"": it matches no registry entry
validation.feature:55: undefined step "I type "7" into the "Access code" field": it matches no registry entry
validation.feature:56: undefined step "the items of the "Access code requirements" list read "Use at least one uppercase letter status incomplete, Use at least one number status complete"": it matches no registry entry
validation.feature:60: undefined step "I type "River7" into the "Access code" field": it matches no registry entry
validation.feature:61: undefined step "the items of the "Access code requirements" list read "Use at least one uppercase letter status complete, Use at least one number status complete"": it matches no registry entry
validation.feature:62: undefined step "the "Access code requirements" live region comes to say "Use at least one uppercase letter status complete. Use at least one number status complete."": it matches no registry entry
validation.feature:66: undefined step "I type "river" into the "Access code" field": it matches no registry entry
validation.feature:67: undefined step "the items of the "Access code requirements" list read "Use at least one uppercase letter status incomplete, Use at least one number status incomplete"": it matches no registry entry
validation.feature:68: undefined step "the "Access code requirements" live region comes to say "Use at least one uppercase letter status incomplete. Use at least one number status incomplete."": it matches no registry entry
validation.feature:72: undefined step "I type "River7" into the "Access code" field": it matches no registry entry
validation.feature:73: undefined step "I clear the "Access code" field": it matches no registry entry
validation.feature:74: undefined step "the items of the "Access code requirements" list read "Use at least one uppercase letter status incomplete, Use at least one number status incomplete"": it matches no registry entry
validation.feature:75: undefined step "the "Access code" field has the value """: it matches no registry entry
validation.feature:1: @target:react-validation names no declared target
validation.feature:1: @target:react-validation-controlled names no declared target
exit 1
```
