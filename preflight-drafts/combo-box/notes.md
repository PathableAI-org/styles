# Combo box (#1195): draft notes

Approved by the maintainer on 2026-12-23 as recommended in the #1583 gap list
(`../GAP-LIST.md`). The deviations, each with its reason, are in the
feature's description.

## Fixture states

Existing fixtures, each revised in the draft only by C2 (the status region's
`aria-label`):

| State                | Reached by                       | Client-only (#1576)        |
| -------------------- | -------------------------------- | -------------------------- |
| `default`            | server render                    | no; the `default` example  |
| `selected`           | server render (a value prop)     | no; the `selected` example |
| `disabled`           | server render                    | no; not a walked example   |
| `list-open`          | toggle or ArrowDown              | **yes**                    |
| `selected-list-open` | toggle after a choice            | **yes**                    |
| `no-results`         | typing text that matches nothing | **yes**                    |

No new fixture is needed: the filtered list ("Lo", "t") uses only the classes
and attribute names of `list-open`.

## Walk

See the gap list's per-component table. Only scenarios cover: typed filtering, no results, ArrowUp, Escape after typing, a press on an option, the clear button, Tab choosing an option.

## Check output

Run on 2026-12-23 from `main` 5c4cc7f, read-only.

With #1590's steps and the proposed steps in an in-memory registry
(scratch tool, not committed):

```text
combo-box/combo-box.feature:1: @target:react-combo-box names no declared target
combo-box/combo-box.feature:1: @target:react-combo-box-controlled names no declared target
2 problem(s)
```

Against today's registry, `node packages/behaviour-harness/check.mjs`
reports 22 undefined steps and 0 ambiguous:

```text
combo-box/combo-box.feature:42: undefined step "the "Learning pathway" combobox is collapsed": it matches no registry entry
combo-box/combo-box.feature:44: undefined step "the "Learning pathway" combobox has no active option": it matches no registry entry
combo-box/combo-box.feature:51: undefined step "the "Learning pathway" combobox is expanded": it matches no registry entry
combo-box/combo-box.feature:53: undefined step "the options of the "Learning pathway" listbox read "Logistics"": it matches no registry entry
combo-box/combo-box.feature:54: undefined step "the "Learning pathway" combobox has no active option": it matches no registry entry
combo-box/combo-box.feature:61: undefined step "the options of the "Learning pathway" listbox read "No results found"": it matches no registry entry
combo-box/combo-box.feature:67: undefined step "the options of the "Learning pathway" listbox read "Healthcare, IT support, Logistics"": it matches no registry entry
combo-box/combo-box.feature:69: undefined step "the active option of the "Learning pathway" combobox is "Healthcare"": it matches no registry entry
combo-box/combo-box.feature:72: undefined step "the active option of the "Learning pathway" combobox is "IT support"": it matches no registry entry
combo-box/combo-box.feature:74: undefined step "the active option of the "Learning pathway" combobox is "Healthcare"": it matches no registry entry
combo-box/combo-box.feature:76: undefined step "the "Learning pathway" combobox has no active option": it matches no registry entry
combo-box/combo-box.feature:84: undefined step "the active option of the "Learning pathway" combobox is "Logistics"": it matches no registry entry
combo-box/combo-box.feature:92: undefined step "the "Learning pathway" combobox is collapsed": it matches no registry entry
combo-box/combo-box.feature:94: undefined step "the "Learning pathway" combobox has no active option": it matches no registry entry
combo-box/combo-box.feature:100: undefined step "the "Learning pathway" combobox is expanded": it matches no registry entry
combo-box/combo-box.feature:102: undefined step "the options of the "Learning pathway" listbox read "Healthcare, IT support, Logistics"": it matches no registry entry
combo-box/combo-box.feature:110: undefined step "I press the "IT support" option": it matches no registry entry
combo-box/combo-box.feature:120: undefined step "the active option of the "Learning pathway" combobox is "Healthcare"": it matches no registry entry
combo-box/combo-box.feature:125: undefined step "the active option of the "Learning pathway" combobox is "Healthcare"": it matches no registry entry
combo-box/combo-box.feature:126: undefined step "the options of the "Learning pathway" listbox read "Healthcare, IT support, Logistics"": it matches no registry entry
combo-box/combo-box.feature:162: undefined step "the "Learning pathway" combobox is expanded exactly when the "Learning pathway" listbox is open": it matches no registry entry
combo-box/combo-box.feature:171: undefined step "only the active option of the "Learning pathway" combobox is selected": it matches no registry entry
combo-box/combo-box.feature:1: @target:react-combo-box names no declared target
combo-box/combo-box.feature:1: @target:react-combo-box-controlled names no declared target
```

Markup contract (the contract's own rules in Chromium, on the existing
fixtures with the drafted ones laid over them):

```text
## combo-box (as built): contract buildable: true
- default.html: no problem
- disabled.html: no problem
- list-open.html: no problem
- no-results.html: no problem
- selected-list-open.html: no problem
- selected.html: no problem
## combo-box (with own classes): contract buildable: true
- default.html: no problem
- disabled.html: no problem
- list-open.html: no problem
- no-results.html: no problem
- selected-list-open.html: no problem
- selected.html: no problem
```
