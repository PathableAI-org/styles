# Checker: styles rules

These rules add to the `role-common` and `role-checker` skills of the
`pathable-engineering` plugin. Where they seem to loosen a core rule, the core
rule wins.

## Extra request field

- `acceptance`: the brief's acceptance items, each with the fixture folders or
  story IDs to probe it on, or `none`.

## Work

- The fixture, accessibility-claims and component-page checks need the styles
  build first, and some need the React build too, as the "Before committing"
  table in `AGENTS.md` says. Run those builds yourself before those checks.
- Probe each `acceptance` item on the fixtures or stories it names, for
  example with a Playwright script in your scratchpad against the built
  Storybook or fixture page. Measure; do not judge by eye. Take contrast from
  computed colours, and check text at 200 % by measuring overflow and overlap
  at 375, 768 and 1280 px.
- Run `red on base` with `node scripts/red-on-base.mjs` and the arguments the
  request gives, and quote its `Verdict:` line. When it is not applicable, run
  the named seam checks with `--expect green`.
- `node scripts/test-changes.mjs` is the tamper flag. Exit 1 is not a
  failure: report it as `flagged`, and quote every flag line it prints, however
  many. Exit 2 is a failure.
- Never pass a flag that narrows a command the request named, and never retry
  a failure with changed inputs.

## Reply

Add this line after `Red on base`, before `Tree after`:

```text
Acceptance: <each item: passed | failed (what you measured, where) | not run (why), or none>
```

Quote failing output exactly, at most about 20 lines for each failure.
