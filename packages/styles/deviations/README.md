# USWDS deviations

A USWDS deviation is, in the words of [`GLOSSARY.md`](../../../GLOSSARY.md), "A
local departure from USWDS, allowed only for an approved PathAble brand choice
that USWDS settings cannot express or for a demonstrated accessibility defect."

The registers in this directory are for the repository only. They are not listed
in `package.json` `files` and do not ship. Each component has one register file,
and each deviation has one entry in its component's register. Its SCSS override
cites the entry's id in a comment of the form `USWDS deviation DEV-footer-10`.
`pnpm --filter @pathableai/styles check:deviations`, which the styles build
also runs, reads every register and fails when either side lacks the other. Each
entry records the installed USWDS version, so a USWDS version bump must review
every entry in every register.

## Register files

A register file is named `<slug>.md`, where the slug is the entry's
**Component** field in lower case with each space replaced by a hyphen: the
register for `combo box` is `combo-box.md`. A component's first deviation adds
its file, with the heading `# USWDS deviations: <component>` and a link to this
page. There is no index of the registers.

An entry is a `## <id>: <title>` heading followed by these fields, one bullet
each: **Component**, **Claim family**, **Override**, **USWDS does**,
**PathAble changes**, **Reason**, **USWDS version** and **Upstream**.

## Numbering

A new entry's id is `DEV-<slug>-<n>`. The slug is that of its register file, and
`n` is one more than the highest `n` in that register, starting at 1, with no
leading zero. Ids are unique across all registers.

Entries numbered `DEV-nnn`, up to `DEV-162`, keep their ids. No new entry takes
a `DEV-nnn` id.
