/**
 * The shared output rule of a React-only page (public in React, internal in
 * styles): its rendered output prints no Class column and names no internal
 * class in a code panel. Pure: it takes the rendered text. The guidance check
 * (scripts/check-agent-guidance.mjs) and the component page check
 * (packages/styles/scripts/check-component-pages.mjs) both apply it.
 */

/** `text` as a regular expression that matches it literally. */
export const escapeRegExp = (text: string): string =>
  text.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')

const FENCE = /^ {0,3}(`{3,}|~{3,})(.*)$/u
const DELIMITER = /^\s*\|?\s*:?-{1,}:?\s*(\|\s*:?-{1,}:?\s*)*\|?\s*$/u
const MDX_MARKDOWN = /<Markdown>\{("(?:[^"\\]|\\.)*")\}<\/Markdown>/gu
const STORY_SOURCE = /^\s*(html|react): ("(?:[^"\\]|\\.)*"),?\s*$/u

/** The cells of a table row. */
const cellsOf = (line: string) =>
  line
    .trim()
    .replace(/^\|/u, '')
    .replace(/\|$/u, '')
    .split(/(?<!\\)\|/u)
    .map((cell) => cell.trim())

/** The Markdown of a Storybook page: the text of each `<Markdown>{"…"}</Markdown>` block. */
const mdxMarkdown = (text: string) =>
  [...text.matchAll(MDX_MARKDOWN)]
    .map(([, literal]) => JSON.parse(String(literal)) as string)
    .join('\n\n')

/**
 * The code panels of `text`: its fenced code blocks, or, for a Storybook
 * stories file, the source strings of its `componentDocs`. Each is
 * `{ panel, code }`; `panel` names it for a message. Table rows outside fences
 * are returned as `rows`.
 */
function readOutput(text: string, isStories: boolean) {
  const panels: Array<{ panel: string; code: string }> = []
  const rows: Array<string> = []
  if (isStories) {
    for (const line of text.split('\n')) {
      const match = STORY_SOURCE.exec(line)
      if (match) {
        panels.push({
          panel: `Storybook story ${match[1]} source`,
          code: JSON.parse(String(match[2])) as string,
        })
      }
    }
    return { panels, rows }
  }
  let open: { marker: string; panel: string; lines: Array<string> } | undefined
  for (const line of text.split('\n')) {
    const fence = FENCE.exec(line)
    if (open) {
      if (
        fence &&
        String(fence[1])[0] === open.marker[0] &&
        String(fence[1]).length >= open.marker.length &&
        String(fence[2]).trim() === ''
      ) {
        panels.push({ panel: open.panel, code: open.lines.join('\n') })
        open = undefined
      } else {
        open.lines.push(line)
      }
    } else if (fence) {
      const language = String(fence[2]).trim().split(/\s+/u)[0]
      open = {
        marker: String(fence[1]),
        panel: `${language || 'code'} code block`,
        lines: [],
      }
    } else {
      rows.push(line)
    }
  }
  if (open) panels.push({ panel: open.panel, code: open.lines.join('\n') })
  return { panels, rows }
}

/** The header rows of the Markdown tables among `lines`, as cell lists. */
function tableHeaders(lines: ReadonlyArray<string>) {
  const headers: Array<Array<string>> = []
  for (let at = 0; at + 1 < lines.length; at += 1) {
    if (
      lines[at]?.includes('|') &&
      lines[at + 1]?.includes('|') &&
      DELIMITER.test(String(lines[at + 1])) &&
      lines[at + 1]?.includes('-')
    ) {
      headers.push(cellsOf(String(lines[at])))
    }
  }
  return headers
}

/**
 * The problems of the rendered output `text` of the React-only page `slug`,
 * written to `file`: a Markdown table with a `Class` column, and each of
 * `internalClasses` named inside a code panel (a fenced code block, or the
 * `componentDocs` source string of a Storybook story in a `.stories.ts` or `.stories.tsx` file;
 * a `.mdx` file's Markdown is the text of its `<Markdown>` blocks).
 *
 * @param input.file The output file, for the messages.
 * @param input.slug The page's slug.
 * @param input.text The rendered output.
 * @param input.internalClasses The classes the styles package's internal
 *   stylesheets define.
 */
export function reactOnlyOutputProblems({
  file,
  slug,
  text,
  internalClasses,
}: {
  readonly file: string
  readonly slug: string
  readonly text: string
  readonly internalClasses: Iterable<string>
}): Array<string> {
  const problems: Array<string> = []
  const { panels, rows } = readOutput(
    file.endsWith('.mdx') ? mdxMarkdown(text) : text,
    /\.stories\.tsx?$/u.test(file),
  )
  if (tableHeaders(rows).some((cells) => cells.includes('Class'))) {
    problems.push(
      `${file} has a table with a Class column, but the output of the React-only page "${slug}" prints no Class column: its styles implementation is internal`,
    )
  }
  for (const name of [...internalClasses].sort()) {
    const named = new RegExp(`(?<![\\w-])${escapeRegExp(name)}(?![\\w-])`, 'u')
    for (const { panel, code } of panels) {
      if (named.test(code)) {
        problems.push(
          `${file} names the internal class ${name} in a ${panel}: a code panel of the React-only page "${slug}" names no internal class`,
        )
      }
    }
  }
  return problems
}

/** The class names in the selectors of the rules of `css`, at-rule preludes aside. */
export function selectorClasses(css: string): Set<string> {
  const classes = new Set<string>()
  const rules = css
    .replace(/\/\*[\s\S]*?\*\//gu, '')
    .replace(/(["'])(?:\\.|(?!\1)[^\\])*\1/gu, '""')
    .replace(/@[\w-]+[^;{}]*;/gu, '')
  for (const [, prelude] of rules.matchAll(/([^{}]+)\{/gu)) {
    if (String(prelude).trim().startsWith('@')) continue
    for (const [, name] of String(prelude).matchAll(/\.(-?[_a-z][\w-]*)/giu)) {
      classes.add(String(name))
    }
  }
  return classes
}

/**
 * The internal classes of each internal stylesheet, by page slug: the classes
 * in the selectors of its CSS rules (at-rule preludes do not count) that no
 * public CSS uses in a selector. A public class the internal CSS only
 * references is not internal. The one computation both the guidance check and
 * the component page check use.
 *
 * @param internalCss Each internal stylesheet's page slug and CSS text.
 * @param publicCss The CSS text of every public stylesheet.
 */
export function internalClassesBySlug(
  internalCss: Iterable<readonly [string, string]>,
  publicCss: Iterable<string>,
): Map<string, Set<string>> {
  const bySlug = new Map<string, Set<string>>()
  for (const [slug, css] of internalCss) {
    const defined = bySlug.get(slug) ?? new Set<string>()
    for (const name of selectorClasses(css)) defined.add(name)
    bySlug.set(slug, defined)
  }
  for (const css of publicCss) {
    if ([...bySlug.values()].every((defined) => defined.size === 0)) break
    for (const name of selectorClasses(css)) {
      for (const defined of bySlug.values()) defined.delete(name)
    }
  }
  return bySlug
}
