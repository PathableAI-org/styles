# Preflight gap list for #1582: the first 11 remaining components

Status: **drafts and gap list waiting for the maintainer's approval.** Nothing
here merges to `main`. The drafts (one `<slug>.feature`, drafted fixtures and
`notes.md` per component) are on the throwaway branch
`preflight/1582-drafts`, under `preflight-drafts/<slug>/`. Each `notes.md`
holds that component's deviations, fixture states, step meanings, walk costing
and raw check output.

## How the preflight ran

- **Steps:** `packages/behaviour-harness/check.mjs` on every draft. Every
  problem it reports is an undefined step listed below, or the expected
  undeclared `@target:react-<slug>` tag. No step is ambiguous, no draft breaks
  a lint rule, and no `@invariant` scenario uses an action. With the proposed
  steps added to an in-memory copy of the registry, only the target errors
  remain.
- **Markup contract:** its own rules (`allowedFor`, `snapshotComponent` and
  `checkMarkup` from `markup-contract.mjs`) run in Chromium on every existing
  and drafted fixture state of the 11 components, against the built styles.
  It ran twice: against the class list as built today, and again with each
  component's own `pathable-<slug>` classes counted as if its internal
  stylesheet existed. That separates rule failures from CSS that the
  component's own pull request adds.
- **Accessibility:** axe, with the walks' rules (`axe-rules.mjs`), on every
  drafted fixture state with the built styles: no violation and no incomplete
  result. Every drafted fixture also passes html-validate with the fixtures'
  config, and Prettier.
- **No preflight tool is committed.**

## Markup-contract results

| Component | Contract buildable today | Rule failures once its own CSS exists | Notes |
| --- | --- | --- | --- |
| Text input | No: no fixture has `pathable-text-input` | None on the drafted password states | Root is a new public wrapper class (C2) |
| Banner | Yes, on drafts | None | Classes wait for its internal CSS |
| Character count | Yes, on drafts | None | Same |
| Validation | Yes, on drafts | 4 or 5 per state: `pathable-checklist`, `pathable-checklist__item(--checked)`, `pathable-alert--validation` | Borrowed classes (C3) |
| In-page navigation | Yes, on drafts | None | Same as Banner |
| Tooltip | Yes, on drafts | None | No `style` attribute: placement by modifier class (C5) |
| File input | Yes, on drafts | None | Same as Banner |
| Input mask | Yes, on drafts | None | Same as Banner |
| Language selector | Yes, on drafts | None | Same as Banner |
| Modal | **No:** `pathable-modal-overlay` wraps `pathable-modal` | None | C1 |
| Header | Yes | None, existing and drafted | |

No state has a `style` attribute or an attribute that no fixture holds. The
closed modal draft stays mounted with `hidden`, so no state leaves the page
without its root.

## Contract decisions (no rule change recommended)

- **C1 Modal root.** Recommended: in the Modal pull request (#1191), make
  `<dialog class="pathable-modal">` the fixtures' top-level element and move
  the scrim to `::backdrop` (a change to the internal fixtures and stylesheet,
  not a public contract). Alternative: change the contract to find the root
  class anywhere in a fixture, a rule change a person approves.
- **C2 Text input root.** Recommended: the password fixtures wrap the label,
  field and toggle in a new public `pathable-text-input`, with
  `pathable-text-input__toggle`; the maintainer accepts both names, as #1181
  requires for any public class. The ten static fixtures stay as they are:
  the contract checks only states a target reaches. Alternative: a declared
  root class on the page, a rule change.
- **C3 Validation's borrowed classes.** Recommended: Validation's draft uses
  its own `pathable-validation__checklist`, `__item` and `__item--checked`
  and no `pathable-alert--validation` (the #1184 pull request settles the
  names). Alternative: let the contract accept classes owned by another
  module, a rule change.
- **C4 Closed states stay mounted.** Modal, Tooltip and Language selector keep
  their root in the page when closed. Recorded in each draft; no rule change.
- **C5 Tooltip placement.** Placement is a modifier class
  (`--top`, `--bottom`, `--left`, `--right`) with no viewport flip, recorded as
  a deviation, because any JavaScript positioning needs a `style` attribute,
  which the contract refuses.
- **C6 Portals are unchecked.** The contract checks the root and its
  descendants only, so markup a portal renders outside the root is never
  checked. No draft portals anything; noted, no change proposed.

## New steps (proposed wording; each needs a person's approval)

Two new parameter types: `element` = `link|field|heading` (not `button`, so
the existing button steps stay unambiguous) and `outside` = `panel|dialog`.
A **field** is the one `input` or `textarea` with exactly that accessible
name; a password input has no role, so it is not a role query.

| # | Pattern | Kind | Used by |
| --- | --- | --- | --- |
| S1 | `I type {string} into the {string} field` | action | Text input, Character count, Input mask, Validation |
| S2 | `I clear the {string} field` | action | Character count, Input mask, Validation |
| S3 | `the {string} field has the value {string}` | assertion | same four |
| S4 | `the {string} field is masked` / `is not masked` (type `password` or not) | assertion | Text input |
| S5 | `the {string} button controls the {string} field` | assertion | Text input |
| S6 | `the {string} field is masked exactly when the {string} button is not pressed` | invariant | Text input |
| S7 | `the {string} field is invalid` / `is not invalid` (`aria-invalid`) | assertion | Character count, File input |
| S8 | `I choose the file(s) {string} in the {string} field` | action | File input |
| S9 | `the {string} field holds the file(s) {string}` / `holds no files` | assertion | File input |
| S10 | `focus is on the {string} {element}` | assertion | Text input, File input, In-page navigation, Language selector, Header |
| S11 | `I press {key} on the {string} {element}` | action | In-page navigation |
| S12 | `I hover over the {string} button` / `link`, and `I move the pointer away` | action | Tooltip |
| S13 | `I press outside the {string} {outside}` | action | Header, Language selector, Modal |
| S14 | `the text {string} is visible` | assertion | Character count, Input mask |
| S15 | `the {string} live region comes to say {string}` (waits up to 2 seconds) | assertion | Character count, Validation |
| S16 | `the items of the {string} list read {string}` | assertion | Validation |
| S17 | `I follow the {string} link` | action | In-page navigation |
| S18 | `the {string} link is current` / `is not current` (`aria-current`) | assertion | In-page navigation |
| S19 | `the page's fragment is {string}` | assertion | In-page navigation |
| S20 | `I scroll to the {string} heading` | action | In-page navigation (scroll-spy) |
| S21 | `at most one link in the {string} navigation is current`, `every link in the {string} navigation points to an element on the page` | invariant | In-page navigation |
| S22 | `the page outside the {string} dialog is inert` | assertion | Modal |
| S23 | `while the {string} dialog is open, focus is inside it` | invariant | Modal |
| S24 | `the {string} panel is visible exactly when its button is expanded`, `the {string} panel has hidden exactly when its button is collapsed` | invariant | Header |

Wording choices to approve:

- **S15** replaces the drafts' `… says {string} within 2 seconds`: the bound
  lives in the step's meaning, not its wording, so no specification states a
  timing. Alternative: no waiting step, and the component updates the region on
  every keystroke, recorded as a deviation from USWDS's 1.2-second delay.
- **S20** is a viewport action. Without it, scroll-spy (the current link
  following the scroll) becomes a recorded deviation and is not checked.
- **Dropped:** Input mask's `the {string} field fits the mask {string}`; S3
  already observes the formatted value.

## Walk changes

Every alphabet addition applies only to a feature that needs it, so the
accordion and Button walks (about 18 minutes per React job) keep their
alphabet and cost.

- **W1 Escape** joins the alphabet of a feature whose scenarios press Escape
  (Modal, Tooltip, Language selector, Header).
- **W2 Dialog openers:** each button whose `aria-controls` names an element
  with role `dialog` (the modal opener has no `aria-expanded`).
- **W3 Hover:** hovering over each element whose `aria-describedby` names a
  tooltip, and moving the pointer away, for a feature that uses S12.
- **W4 Narrow walk:** a feature that names an example `at a narrow viewport`
  in a scenario also walks that example at 320 px. The alphabet is
  recomputed after each step, so buttons hidden at the first render (the
  drawer's "Close menu" and its toggles) join once shown. Invariants may then
  apply at the narrow width. Only Header needs it (the drawer). Banner's
  narrow scenario is the same toggle, so Banner declares no narrow walk.
- **W5 File chooser:** the walk cancels Playwright's `filechooser` event, so
  Enter or Space on a file input neither hangs nor leaves a chooser open
  (self-tested). S8 is not a walk action: the walk has no files to choose.
- **Not walk actions:** S1 and S2 (no text to type), S17 and S20, and the
  pointer press outside (S13). Those states are scenario-only.

## Per component: walk, narrow width, scenario-only states and budget

Costs are per React target job at length 3, against the 20-minute soft
budget.

| Component | Walk actions | Narrow walk | Only scenarios cover | Estimate |
| --- | --- | --- | --- | --- |
| Text input | toggle, Enter, Space, Tab, Shift+Tab | No | typed text, value kept across toggling | ~3 min; the renderer waits for hydration |
| Banner | toggle + 4 keys | No | — | ~5 min |
| Character count | 4 keys | No | counts after typing, over-limit | ~3 min |
| Validation | 4 keys | No | requirements met as typed | ~2.5 min |
| In-page navigation | 4 keys | No | following a link by pointer, scroll-spy | ~4 min (link actions would take it to 17–25 min, so none) |
| Tooltip | 4 keys + Escape + hover + move away | No | — | 4–6 min |
| File input | 4 keys (W5) | No | every chosen, refused and replaced file | 3–4 min |
| Input mask | 4 keys | No | formatted typing | ~4 min |
| Language selector | toggle + 4 keys + Escape | No | press outside | 6–7 min |
| Modal | opener + 4 keys + Escape (W1, W2) | No | Tab wrap, a second Escape, press outside | 5–8 min per target |
| Header | toggles + 4 keys + Escape; drawer at 320 px (W4) | **Yes** | press outside | 10–13 min default + 4–6 min narrow; **2 shards** |

Declare four Header examples (basic, extended, megamenu, two-submenus);
submenu-open and mobile-menu-open stay fixtures for the drawer scenarios.

## Client-only states (as #1576 defines them)

| Component | Client-only fixtures | Condition |
| --- | --- | --- |
| Text input | `password-toggle`, `password-shown` | Server renders a plain password field |
| Character count | `counting`, `over-limit` | Server keeps native `maxlength` |
| Validation | `checking`, `partly-met` | Server renders the plain list |
| Input mask | `masked`, `masked-partial` | |
| Tooltip | `open`, `open-bottom`, `open-left`, `open-right` | Unless the maintainer wants a controlled `open` prop |
| File input | `selected-file`, `selected-files`, `invalid-file-type`, `drag-over` | No controlled target: the browser owns the chosen files |
| Language selector | none | `open` is reachable by `defaultExpanded` |
| Banner | none | `defaultExpanded` / `expanded` props |
| In-page navigation | none | if the current section is a prop |
| Header | none | if the open submenu and the drawer are props; otherwise `megamenu`, `submenu-open`, `mobile-menu-open` |
| Modal | none | under C1, the open fixtures are client-only (opened by `showModal`) |

## Decisions the drafts need from the maintainer

1. **Banner wording:** USWDS's banner is a U.S. government notice. The draft
   uses placeholders ("An official website of PathAble", "pathable.ai"). What
   should PathAble's banner say?
2. **Text input toggle label:** stays "Show password" and uses `aria-pressed`
   (the Authoring Practices), against USWDS's label swap.
3. **File input:** no image thumbnails and no `aria-label` override of the
   field's name (both are USWDS behaviour).
4. **Header drawer:** stays a navigation landmark, not a dialog. Who makes
   the page behind it `inert` (the component or the consumer) is settled on
   the Header page.
5. **In-page navigation:** its root is a container that holds both the
   navigation and the content (as USWDS's container does), with no `aside`.

Every other deviation is recorded, with its reason, in that component's
feature description and `notes.md`.

## Fit: one pull request, or a split

The harness work is 24 step entries with definitions and self-tests, two
parameter types, five walk changes, and no contract rule change (if C1–C3
are taken). That is too much for one reviewable pull request. Recommended
split:

- **This issue (#1582):** fields, files, focus, text and live regions:
  S1–S10, S14–S16, and W5. These serve Text input, Character count, Validation, Input
  mask and File input.
- **A new child of #1169, blocked by this one (it uses S10):** link, pointer,
  dialog and navigation steps, and the walk changes: S11–S13 and S17–S24,
  and W1–W4. These serve In-page navigation, Tooltip, Language selector, Modal
  and Header, and block those five issues.

Banner needs no harness change and is not blocked by either.
