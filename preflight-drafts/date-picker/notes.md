# Date picker (#1198): draft notes

Approved by the maintainer on 2026-12-23 as recommended in the #1583 gap list
(`../GAP-LIST.md`). The deviations, each with its reason, are in the
feature's description.

## Fixture states

Existing fixtures, each revised in the draft by C2 (the status region's
`aria-label`) and C3 (`tabindex="0"` on the focused date, month or year and
`-1` on the others):

| State              | Reached by                             | Client-only (#1576)            |
| ------------------ | -------------------------------------- | ------------------------------ |
| `default`          | server render                          | no; the `default` example      |
| `default-date`     | server render (a value prop)           | no; the `default-date` example |
| `disabled`         | server render                          | no; not a walked example       |
| `calendar-open`    | the toggle                             | **yes**                        |
| `month-selection`  | the month button                       | **yes**                        |
| `year-selection`   | the year button                        | **yes**                        |
| `restricted-range` | the toggle, with a minimum and maximum | **yes** (open)                 |

The `restricted-range` example renders closed on the server (06/17/2026, 8
June to 20 July 2026); its React example needs a closed state, which the
component pull request adds as a fixture (for example
`restricted-range-closed`) or by declaring the example from `default-date`
with the range props. The calendar opened on an empty field (today focused,
no date selected) uses only the classes and attributes of `calendar-open`.

## Walk

See the gap list's per-component table. Only scenarios cover: ArrowLeft and ArrowUp, Home, End, the Page keys, the month and year lists, typed and invalid dates, a press on a date, a press outside, the range clamp.

## Check output

Run on 2026-12-23 from `main` 5c4cc7f, read-only.

With #1590's steps and the proposed steps in an in-memory registry
(scratch tool, not committed):

```text
date-picker/date-picker.feature:1: @target:react-date-picker names no declared target
date-picker/date-picker.feature:1: @target:react-date-picker-controlled names no declared target
2 problem(s)
```

Against today's registry, `node packages/behaviour-harness/check.mjs`
reports 16 undefined steps and 0 ambiguous:

```text
date-picker/date-picker.feature:54: undefined step "the "22 June 2026 Monday" button is current": it matches no registry entry
date-picker/date-picker.feature:61: undefined step "the cell of the "15 June 2026 Monday" button is selected": it matches no registry entry
date-picker/date-picker.feature:62: undefined step "the cell of the "22 June 2026 Monday" button is not selected": it matches no registry entry
date-picker/date-picker.feature:98: undefined step "I press PageDown": it matches no registry entry
date-picker/date-picker.feature:100: undefined step "I press PageUp": it matches no registry entry
date-picker/date-picker.feature:102: undefined step "I press Shift+PageDown": it matches no registry entry
date-picker/date-picker.feature:104: undefined step "I press Shift+PageUp": it matches no registry entry
date-picker/date-picker.feature:135: undefined step "I press outside the "Choose date" dialog": it matches no registry entry
date-picker/date-picker.feature:163: undefined step "the cell of the "4 July 2026 Saturday" button is selected": it matches no registry entry
date-picker/date-picker.feature:180: undefined step "the cell of the "June" button is selected": it matches no registry entry
date-picker/date-picker.feature:191: undefined step "the cell of the "2026" button is selected": it matches no registry entry
date-picker/date-picker.feature:199: undefined step "the "7 June 2026 Sunday" button is disabled": it matches no registry entry
date-picker/date-picker.feature:200: undefined step "the "8 June 2026 Monday" button is not disabled": it matches no registry entry
date-picker/date-picker.feature:212: undefined step "while the "Choose date" dialog is open, focus is inside it": it matches no registry entry
date-picker/date-picker.feature:216: undefined step "every grid has one tab stop": it matches no registry entry
date-picker/date-picker.feature:217: undefined step "every grid has at most one selected cell": it matches no registry entry
date-picker/date-picker.feature:1: @target:react-date-picker names no declared target
date-picker/date-picker.feature:1: @target:react-date-picker-controlled names no declared target
```

Markup contract (the contract's own rules in Chromium, on the existing
fixtures with the drafted ones laid over them):

```text
## date-picker (as built): contract buildable: true
- calendar-open.html: no problem
- default-date.html: no problem
- default.html: no problem
- disabled.html: no problem
- month-selection.html: no problem
- restricted-range.html: no problem
- year-selection.html: no problem
## date-picker (with own classes): contract buildable: true
- calendar-open.html: no problem
- default-date.html: no problem
- default.html: no problem
- disabled.html: no problem
- month-selection.html: no problem
- restricted-range.html: no problem
- year-selection.html: no problem
```
