# Agent Instructions: component pages

This folder is the private workspace `@pathableai/component-pages`. It holds
the component pages, the shared product specifications that the styles and
React consumer guidance and the Storybook docs are built from.

- The pages are the Markdown files directly in [`pages/`](pages/), one per
  component, named after its slug. Every Markdown file directly in `pages/` is
  a page, and nothing outside it is.
- The consumer guidance entry point source,
  [`entry-point.md`](entry-point.md), and the React guidance sources in
  [`react/`](react/) stay at the workspace root. They are not pages.
- How to write a page, its front matter and its placeholders is in
  [`README.md`](README.md). Read it before changing a page.
- A page's text is shipped to consumers through the built guidance. A change
  to a page is a change to `@pathableai/styles` consumer agent guidance: see
  the root [`AGENTS.md`](../AGENTS.md) for the checks it needs and the
  [`changeset` skill](../.agents/skills/changeset/).
- The workspace depends on no other workspace in this repository.
