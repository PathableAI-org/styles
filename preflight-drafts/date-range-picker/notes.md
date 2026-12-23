# Date range picker (#1200): draft notes

Approved by the maintainer on 2026-12-23 as recommended in the #1583 gap list
(`../GAP-LIST.md`). The deviations, each with its reason, are in the
feature's description.

## Fixture states

Existing fixtures, each revised in the draft by C2 and C3, as for the date
picker:

| State                     | Reached by                                 | Client-only (#1576)          |
| ------------------------- | ------------------------------------------ | ---------------------------- |
| `default`                 | server render                              | no; the `default` example    |
| `both-dates`              | server render (value props)                | no; the `both-dates` example |
| `disabled`                | server render                              | no; not a walked example     |
| `end-calendar-open-empty` | the end toggle with no dates               | **yes**                      |
| `end-calendar-open`       | the end toggle with both dates             | **yes**                      |
| `restricted-range`        | the end toggle, with a minimum and maximum | **yes**                      |

No fixture shows the start calendar open; it uses the same classes and
attribute names as the end calendar, so the contract needs none. The
documentation may still want one.

## Walk

See the gap list's per-component table. Only scenarios cover: typed limits, choosing a start date by pointer, the Page-key clamp.

## Check output

Run on 2026-12-23 from `main` 5c4cc7f, read-only.

With #1590's steps and the proposed steps in an in-memory registry
(scratch tool, not committed):

```text
date-range-picker/date-range-picker.feature:1: @target:react-date-range-picker names no declared target
date-range-picker/date-range-picker.feature:1: @target:react-date-range-picker-controlled names no declared target
2 problem(s)
```

Against today's registry, `node packages/behaviour-harness/check.mjs`
reports 12 undefined steps and 0 ambiguous:

```text
date-range-picker/date-range-picker.feature:51: undefined step "the "9 June 2026 Tuesday" button is disabled": it matches no registry entry
date-range-picker/date-range-picker.feature:52: undefined step "the "10 June 2026 Wednesday" button is not disabled": it matches no registry entry
date-range-picker/date-range-picker.feature:58: undefined step "the cell of the "10 June 2026 Wednesday" button is selected": it matches no registry entry
date-range-picker/date-range-picker.feature:59: undefined step "the "18 June 2026 Thursday" button is not disabled": it matches no registry entry
date-range-picker/date-range-picker.feature:60: undefined step "the "19 June 2026 Friday" button is disabled": it matches no registry entry
date-range-picker/date-range-picker.feature:66: undefined step "the "11 June 2026 Thursday" button is disabled": it matches no registry entry
date-range-picker/date-range-picker.feature:67: undefined step "the "12 June 2026 Friday" button is not disabled": it matches no registry entry
date-range-picker/date-range-picker.feature:72: undefined step "I press PageUp": it matches no registry entry
date-range-picker/date-range-picker.feature:102: undefined step "while the "Choose start date" dialog is open, focus is inside it": it matches no registry entry
date-range-picker/date-range-picker.feature:103: undefined step "while the "Choose end date" dialog is open, focus is inside it": it matches no registry entry
date-range-picker/date-range-picker.feature:107: undefined step "every grid has one tab stop": it matches no registry entry
date-range-picker/date-range-picker.feature:108: undefined step "every grid has at most one selected cell": it matches no registry entry
date-range-picker/date-range-picker.feature:1: @target:react-date-range-picker names no declared target
date-range-picker/date-range-picker.feature:1: @target:react-date-range-picker-controlled names no declared target
```

Markup contract (the contract's own rules in Chromium, on the existing
fixtures with the drafted ones laid over them):

```text
## date-range-picker (as built): contract buildable: true
- both-dates.html: no problem
- default.html: no problem
- disabled.html: no problem
- end-calendar-open-empty.html: no problem
- end-calendar-open.html: no problem
- restricted-range.html: no problem
## date-range-picker (with own classes): contract buildable: true
- both-dates.html: no problem
- default.html: no problem
- disabled.html: no problem
- end-calendar-open-empty.html: no problem
- end-calendar-open.html: no problem
- restricted-range.html: no problem
```
