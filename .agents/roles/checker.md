# Checker: styles rules

These rules add to the `role-common` and `role-checker` skills of the
`pathable-engineering` plugin. Where they seem to loosen a core rule, the core
rule wins.

## Extra request fields

- `acceptance`: the brief's acceptance items, each with the fixture folders or
  story IDs to probe it on, or `none`.
- `tamper`: the tamper flag command, `node scripts/test-changes.mjs` with the
  branch's base. Run it as given, at once with the checks of the first stage
  (after the checks when `stages` is `none`), and report it on its own reply
  line below, never under `Checks`. Its exit 2 is a failed check of the first
  stage, so no later stage starts; its exit 1 is not a failure.

## Work

- The React unit tests and the fixture, accessibility-claims and
  component-page checks need the styles build first, and some need the React
  build too, as the "Before committing" table in `AGENTS.md` says. Run each
  build yourself once, at the start of the first stage that holds a check
  needing it and before that stage's checks start. Never run a build at the
  same time as a check that reads its output.
- The React behaviour walks (`test:browser:react`) need the styles build and
  then the Storybook build. Run them in the background with a `timeout` of
  7200000 ms: the default stops a background command after 30 minutes, before
  they finish.
- Run the accessibility claims check (`check:claims:sharded`) in the
  background with a `timeout` of 7200000 ms too, because it can take close to
  the default 30 minutes. When it fails, report each failed run it names, with
  the command it gives for running that one alone. Do not run that command
  yourself: the lead decides.
- The harness `check` runs its four parts side by side, and every part runs to
  its end. When it fails, report each failed part it names, with the command
  it gives for running that one alone. Do not run that command yourself: the
  lead decides.
- Probe each `acceptance` item on the fixtures or stories it names, for
  example with a Playwright script in your scratchpad against the built
  Storybook or fixture page. Measure; do not judge by eye. Take contrast from
  computed colours, and check text at 200 % by measuring overflow and overlap
  at 375, 768 and 1280 px.
- Run `red on base` with `node scripts/red-on-base.mjs` and the arguments the
  request gives, and quote its `Verdict:` line. When it is not applicable, run
  the named seam checks with `--expect green`.
- Never pass a flag that narrows a command the request named, and never retry
  a failure with changed inputs.

## Reply

Add these lines after `Red on base`, before `Tree after`:

```text
Acceptance: <each item: passed | failed (what you measured, where) | not run (why), or none>
Tamper flag: <exit 0: none | exit 1: every flag line it printed, quoted in full | exit 2: failed, with its error>
```

Exit 2 of the tamper flag is a failed check: name it under `Open` as well.

Quote failing output exactly, at most about 20 lines for each failure.
