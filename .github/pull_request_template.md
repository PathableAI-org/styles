## Decisions for the reviewer

<!-- Required first section. 3–5 bullets, each labelled Tradeoff, Contract change, Accepted limitation, Beyond scope, Evidence substitution, or Outstanding manual check. Every limitation, check not run or not passing, workaround, and pending manual check mentioned below must appear here. With nothing to decide, write: None: stays inside the stated contract, with no limitations. -->

-

## Tier

<!-- See "Risk tiers" in .agents/git-workflow.md. -->

- Risk tier: High / Standard / Light <!-- and add the matching risk:high, risk:standard or risk:light label -->
- Triggers that matched, or why none applies:
- Merge: routine / needs a person (High), and who approved at which head SHA <!-- See "Merge timing" in .agents/git-workflow.md. -->
- Issue: <!-- A child issue of an epic: Closes #<n>. Any other issue, including an epic or a consumer need: Closes <url-or-#n> only if merging satisfies the issue (a consumer need is closed by hand once released), otherwise Contributes to <url-or-#n>. When the issue has a milestone, set it on the pull request in the request right after the one that opens it, before pushing again or reading any review or CI result. -->

## Change

<!-- What changed and why, in source-first order: @pathableai/styles, then @pathableai/react, then consumer agent guidance. Name the tokens, classes, exports and props affected. -->

## Evidence

<!-- One row per claim. For High work, number the claims. For UI changes, link the stories and attach screenshots. -->

| Claim | Result | Evidence | Limits |
| ----- | ------ | -------- | ------ |
|       |        |          |        |

Test changes: <!-- Each deleted, skipped, loosened, moved or stricter check and each change to protected evidence, with the person's answer or "decided without asking"; or none. -->

Stops for the person: <!-- Each stop as category: question → answer, changed what shipped: yes or no; or none. Categories are the shared orchestrate skill's question log (for example scope, weakens-check, design-trade-off, merge-approval). -->

Decided without asking: <!-- Each decision the lead made itself, or none. A decided item that is also a tradeoff for the reviewer appears in Decisions for the reviewer too, once each. See "Decided without asking" in .agents/git-workflow.md. -->

| Category | Decision | Reason | To reverse |
| -------- | -------- | ------ | ---------- |
|          |          |        |            |

## Changeset

<!-- Either: the changeset file, the packages it bumps, and the bump type. Or: why none is needed (nothing a consumer installs changed). -->

## Validation

- [ ] Checks from `AGENTS.md` "Before committing" for the files changed, with results above, and what was not run and why
- [ ] Evidence required by this tier in `.agents/git-workflow.md`
- [ ] Docs under `docs/` and the package READMEs updated where current behaviour changed
- [ ] Consumer agent guidance updated, or not affected (`pnpm check:agent-guidance`)
- [ ] No temporary probes or generated output committed
