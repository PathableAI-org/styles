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
- Most pages ship to consumers through the built guidance, so changing one
  changes `@pathableai/styles` consumer agent guidance. A settings page
  (`kind: settings`) is for the Storybook only and ships in no package. The
  root [`AGENTS.md`](../AGENTS.md) routes the checks a change needs, and the
  [`changeset` skill](../.agents/skills/changeset/) decides whether it needs
  a changeset.
- Code outside this folder reads the pages only through the package's reader
  (`readPages`, `readPagesAt` and the rest of its exports), as
  [`README.md`](README.md#reading-pages-from-code) says, never by a path.
- The rules a page's front matter must meet are the Effect Schemas in
  [`declaration.ts`](declaration.ts); validate from code with its exports, as
  [`README.md`](README.md#validating-pages-from-code) says, and keep no copy of a rule.
- Rendering the pages for a target is `renderTarget`, from plain data, as
  [`README.md`](README.md#rendering-from-code) says; the generator only gathers
  the inputs and writes the files.
- The rules that need only the pages are `pageProblems` and
  `frontMatterProblems` in [`page-rules.ts`](page-rules.ts) and the async
  `linkProblems` in [`link-rules.ts`](link-rules.ts), run by
  `pnpm --filter @pathableai/component-pages check`, as
  [`README.md`](README.md#checking-pages) says; add a page-only rule there,
  not in the styles check.
- The code is TypeScript on Effect v4, run by Node from its source. Follow the
  [Effect conventions](../.agents/effect.md) and the
  [tooling conventions](../packages/tooling/AGENTS.md).
- The exported functions are plain functions that return or throw, because
  JavaScript code calls them. The program that runs `check` is the only Effect
  program here, with one exception: [`markdown.ts`](markdown.ts) runs the
  shared `Markdown` service synchronously for those functions. Parse Markdown
  and front matter only through it. Two places cannot: the link check in
  [`link-rules.ts`](link-rules.ts) gives `unified-engine` a processor, and
  [`render/page.ts`](render/page.ts) parses front matter text it has already
  cut from the page as bare YAML.
- The workspace depends on no other workspace in this repository except
  `@pathableai/tooling`, which holds none of its rules.
