---
applyTo: 'packages/react/**'
---

# React consumer guidance review

When reviewing changes under `packages/react`, consider whether they change the
consumer-visible contract described in the React consumer guidance. That
guidance is generated at build time, not committed, from the shared component
pages in `components/` (including `components/entry-point.md` and
`components/react/`) and the React examples in `fixtures/`. A guidance update
changes those sources, never files inside `packages/react`.

Request a guidance update when a change affects public exports, component
selection advice, supported styling or theming, accessibility requirements,
package entry points, or server/client and browser-JavaScript boundaries.

Do not request guidance churn for tests, stories, formatting, refactors with no
consumer-visible effect, or implementation details that preserve the public
contract. The installed package's runtime and declarations remain the source of
truth.
