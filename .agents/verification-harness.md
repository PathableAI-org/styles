# Verification harness: claims and evidence channels

The orchestrate lead reads this file to draft claims for High work, and the
verifier reads it to observe them. Paths are from the repository root.

## Claims

- High work numbers its claims `V-001`, `V-002` and so on in the delivery
  issue, and repeats them in the pull request's Evidence table.
- Each claim states the meaningful violation, the observation that tells the
  claim from that violation, and the one evidence channel below that can make
  that observation.
- For High new behaviour, a maintainer accepts the issue's claims and
  implementation approach before work begins. When a claim must change during
  implementation, update the issue and stop for the maintainer. Never change
  the pull request's evidence instead. The one exception is a change an epic's
  standing decision covers, as
  [Corrections](git-workflow.md#corrections) says.
- A delivery's verification seams are the places its outcome is observed, such
  as one fixture or one story. Each seam is observed through exactly one
  channel.

### No spec

This repository keeps no spec and no requirements, so it has no accepted claims
(the `pathable-engineering` `plan-verification` skill's "Accepted claims"). The
shared skills' rules for them never apply here: durable protection for every
accepted claim, accepted gaps in that protection, missing claims, and the
`claim-problem` and `requirement-problem` stops. None of these is an accepted
claim:

- a numbered claim of a delivery;
- a guarantee or an accessibility claim on a component page;
- a scenario or invariant in a behaviour specification.

[`docs/testing/README.md`](../docs/testing/README.md) says how the last two are
checked. A new durable check still needs a named consumer that depends on what
it shows.

## Evidence channels

| Channel                | What it observes                                                                                                                                                                                                                  |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `storybook-test`       | Named stories' play functions and rendered axe checks through `pnpm test:storybook-styles`                                                                                                                                        |
| `visual`               | Rendering captured by `scripts/visual-capture.mjs` and screenshots                                                                                                                                                                |
| `browser`              | Playwright observation of keyboard order, focus, responsive layouts, text zoom, forced colors and reduced motion                                                                                                                  |
| `package`              | Packed-package contents, exports, declarations and consumer installation                                                                                                                                                          |
| `agent-guidance`       | `pnpm check:agent-guidance` on the packed `@pathableai/react` and `@pathableai/styles` tarballs                                                                                                                                   |
| `unit-test`            | `pnpm --filter @pathableai/react test:unit`; `pnpm --filter @pathableai/behaviour-harness test` for the behaviour harness                                                                                                         |
| `tooling-test`         | `pnpm test:tooling`, the root tooling-test script, including the `@effect/vitest` suites                                                                                                                                          |
| `ci`                   | A named check's conclusion and job summary on a pull request head SHA (for example the `Oracle guard` job, which `CI result` requires)                                                                                            |
| `assistive-technology` | A person's manual screen-reader or other assistive-technology check                                                                                                                                                               |
| `fixture`              | Fixture markup through `pnpm --filter @pathableai/fixtures check`; contract and axe checks through `pnpm --filter @pathableai/harness check`, React parity, server safety and CSS coverage through its `check:react-*` scripts    |
| `component-page`       | Component pages through `pnpm --filter @pathableai/styles test:component-pages` and `check:component-pages`                                                                                                                       |

Pick the channel that can observe the fact. A build does not prove keyboard
behaviour, a DOM snapshot does not prove rendering, and a source diff does not
prove the packed consumer artifact.

Use synthetic content only. Durable regression coverage stays in committed
stories and tests; temporary probes, screenshots and transcripts are review
evidence and are never committed.

## Evidence the verifier cites

The verifier takes the checker's latest report on the head (the `check report`
request field). It cites a passed check as a claim's evidence only when that
check observes through the claim's channel and would fail for a meaningful
violation of the claim. It builds the head in a fresh
detached worktree only for the claims it must observe itself, and builds
nothing when every claim is cited. It never reuses the lead's build output for
a claim it observes itself. It may run and reply after the push, beside CI; its
reply gates the High merge approval (the pull request's ready state), not the
push.

## Limits

- The harness observes this repository's styles Storybook and packed
  packages, never behaviour inside a consuming application.
- Automated accessibility checks do not replace a manual keyboard or
  assistive-technology check where a claim needs one. Such a claim stays
  `not observed` until a person records the observation.
