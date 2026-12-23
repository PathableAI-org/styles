# Time picker (#1196): draft notes

Approved by the maintainer on 2026-12-23 as recommended in the #1583 gap list
(`../GAP-LIST.md`). The deviations, each with its reason, are in the
feature's description.

## Fixture states

No page or fixture exists. All seven are drafted, with their own
`pathable-time-picker__*` classes (C1), hours 9:00am to 5:00pm at a 60-minute
step, the hint "hh:mm am or pm" and a named status region (C2):

| State                | Reached by                       | Client-only (#1576)        |
| -------------------- | -------------------------------- | -------------------------- |
| `default`            | server render                    | no; the `default` example  |
| `selected`           | server render (a value prop)     | no; the `selected` example |
| `disabled`           | server render                    | no; not a walked example   |
| `list-open`          | toggle or ArrowDown              | **yes**                    |
| `selected-list-open` | toggle after a choice            | **yes**                    |
| `filtered`           | typing "1"                       | **yes**                    |
| `no-results`         | typing text that matches nothing | **yes**                    |

The Time picker issue also owns its page and internal stylesheet; the
contract builds on these drafts once that stylesheet holds the classes.

## Walk

See the gap list's per-component table. Only scenarios cover: typed filtering and the a/p shorthand, no results, a press on a time, Escape after typing.

## Check output

Run on 2026-12-23 from `main` 5c4cc7f, read-only.

With #1590's steps and the proposed steps in an in-memory registry
(scratch tool, not committed):

```text
time-picker/time-picker.feature:1: @target:react-time-picker names no declared target
time-picker/time-picker.feature:1: @target:react-time-picker-controlled names no declared target
2 problem(s)
```

Against today's registry, `node packages/behaviour-harness/check.mjs`
reports 13 undefined steps and 0 ambiguous:

```text
time-picker/time-picker.feature:40: undefined step "the "Appointment time" combobox is collapsed": it matches no registry entry
time-picker/time-picker.feature:42: undefined step "the "Appointment time" combobox has no active option": it matches no registry entry
time-picker/time-picker.feature:48: undefined step "the options of the "Appointment time" listbox read "9:00am, 10:00am, 11:00am, 12:00pm, 1:00pm, 2:00pm, 3:00pm, 4:00pm, 5:00pm"": it matches no registry entry
time-picker/time-picker.feature:55: undefined step "the options of the "Appointment time" listbox read "10:00am, 11:00am, 12:00pm, 1:00pm"": it matches no registry entry
time-picker/time-picker.feature:56: undefined step "the "Appointment time" combobox has no active option": it matches no registry entry
time-picker/time-picker.feature:62: undefined step "the options of the "Appointment time" listbox read "4:00pm"": it matches no registry entry
time-picker/time-picker.feature:67: undefined step "the options of the "Appointment time" listbox read "No results found"": it matches no registry entry
time-picker/time-picker.feature:74: undefined step "the active option of the "Appointment time" combobox is "10:00am"": it matches no registry entry
time-picker/time-picker.feature:76: undefined step "the active option of the "Appointment time" combobox is "11:00am"": it matches no registry entry
time-picker/time-picker.feature:85: undefined step "I press the "2:00pm" option": it matches no registry entry
time-picker/time-picker.feature:93: undefined step "the active option of the "Appointment time" combobox is "1:00pm"": it matches no registry entry
time-picker/time-picker.feature:112: undefined step "the "Appointment time" combobox is expanded exactly when the "Appointment time" listbox is open": it matches no registry entry
time-picker/time-picker.feature:121: undefined step "only the active option of the "Appointment time" combobox is selected": it matches no registry entry
time-picker/time-picker.feature:1: @target:react-time-picker names no declared target
time-picker/time-picker.feature:1: @target:react-time-picker-controlled names no declared target
```

Markup contract (the contract's own rules in Chromium, on the existing
fixtures with the drafted ones laid over them):

```text
## time-picker (as built): contract buildable: true
- default.html: the class "pathable-time-picker" is not in the fixtures and the styles class list (x1); the class "pathable-time-picker__input" is not in the fixtures and the styles class list (x1); the class "pathable-time-picker__clear-input" is not in the fixtures and the styles class list (x1); the class "pathable-time-picker__input-button-separator" is not in the fixtures and the styles class list (x1); the class "pathable-time-picker__toggle-list" is not in the fixtures and the styles class list (x1); the class "pathable-time-picker__list" is not in the fixtures and the styles class list (x1); the class "pathable-time-picker__list-option" is not in the fixtures and the styles class list (x9)
- disabled.html: the class "pathable-time-picker" is not in the fixtures and the styles class list (x1); the class "pathable-time-picker__input" is not in the fixtures and the styles class list (x1); the class "pathable-time-picker__clear-input" is not in the fixtures and the styles class list (x1); the class "pathable-time-picker__input-button-separator" is not in the fixtures and the styles class list (x1); the class "pathable-time-picker__toggle-list" is not in the fixtures and the styles class list (x1); the class "pathable-time-picker__list" is not in the fixtures and the styles class list (x1); the class "pathable-time-picker__list-option" is not in the fixtures and the styles class list (x9)
- filtered.html: the class "pathable-time-picker" is not in the fixtures and the styles class list (x1); the class "pathable-time-picker__input" is not in the fixtures and the styles class list (x1); the class "pathable-time-picker__clear-input" is not in the fixtures and the styles class list (x1); the class "pathable-time-picker__input-button-separator" is not in the fixtures and the styles class list (x1); the class "pathable-time-picker__toggle-list" is not in the fixtures and the styles class list (x1); the class "pathable-time-picker__list" is not in the fixtures and the styles class list (x1); the class "pathable-time-picker__list-option" is not in the fixtures and the styles class list (x4)
- list-open.html: the class "pathable-time-picker" is not in the fixtures and the styles class list (x1); the class "pathable-time-picker__input" is not in the fixtures and the styles class list (x1); the class "pathable-time-picker__clear-input" is not in the fixtures and the styles class list (x1); the class "pathable-time-picker__input-button-separator" is not in the fixtures and the styles class list (x1); the class "pathable-time-picker__toggle-list" is not in the fixtures and the styles class list (x1); the class "pathable-time-picker__list" is not in the fixtures and the styles class list (x1); the class "pathable-time-picker__list-option" is not in the fixtures and the styles class list (x9)
- no-results.html: the class "pathable-time-picker" is not in the fixtures and the styles class list (x1); the class "pathable-time-picker__input" is not in the fixtures and the styles class list (x1); the class "pathable-time-picker__clear-input" is not in the fixtures and the styles class list (x1); the class "pathable-time-picker__input-button-separator" is not in the fixtures and the styles class list (x1); the class "pathable-time-picker__toggle-list" is not in the fixtures and the styles class list (x1); the class "pathable-time-picker__list" is not in the fixtures and the styles class list (x1); the class "pathable-time-picker__list-option--no-results" is not in the fixtures and the styles class list (x1)
- selected-list-open.html: the class "pathable-time-picker" is not in the fixtures and the styles class list (x1); the class "pathable-time-picker__input" is not in the fixtures and the styles class list (x1); the class "pathable-time-picker__clear-input" is not in the fixtures and the styles class list (x1); the class "pathable-time-picker__input-button-separator" is not in the fixtures and the styles class list (x1); the class "pathable-time-picker__toggle-list" is not in the fixtures and the styles class list (x1); the class "pathable-time-picker__list" is not in the fixtures and the styles class list (x1); the class "pathable-time-picker__list-option" is not in the fixtures and the styles class list (x9)
- selected.html: the class "pathable-time-picker" is not in the fixtures and the styles class list (x1); the class "pathable-time-picker__input" is not in the fixtures and the styles class list (x1); the class "pathable-time-picker__clear-input" is not in the fixtures and the styles class list (x1); the class "pathable-time-picker__input-button-separator" is not in the fixtures and the styles class list (x1); the class "pathable-time-picker__toggle-list" is not in the fixtures and the styles class list (x1); the class "pathable-time-picker__list" is not in the fixtures and the styles class list (x1); the class "pathable-time-picker__list-option" is not in the fixtures and the styles class list (x9)
## time-picker (with own classes): contract buildable: true
- default.html: no problem
- disabled.html: no problem
- filtered.html: no problem
- list-open.html: no problem
- no-results.html: no problem
- selected-list-open.html: no problem
- selected.html: no problem
```
