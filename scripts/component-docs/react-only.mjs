/**
 * The shared output rule of a React-only page (public in React, internal in
 * styles): its rendered output prints no Class column and names no internal
 * class in a code panel. Pure: it takes the rendered text. The guidance check
 * (scripts/check-agent-guidance.mjs) and the component page check
 * (packages/styles/scripts/check-component-pages.mjs) both apply it.
 */

/** `text` as a regular expression that matches it literally. */
export const escapeRegExp = (text) =>
  text.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')

const FENCE = /^ {0,3}(`{3,}|~{3,})(.*)$/u
const DELIMITER = /^\s*\|?\s*:?-{1,}:?\s*(\|\s*:?-{1,}:?\s*)*\|?\s*$/u
const MDX_MARKDOWN = /<Markdown>\{("(?:[^"\\]|\\.)*")\}<\/Markdown>/gu
const STORY_SOURCE = /^\s*(html|react): ("(?:[^"\\]|\\.)*"),?\s*$/u

/** The cells of a table row. */
const cellsOf = (line) =>
  line
    .trim()
    .replace(/^\|/u, '')
    .replace(/\|$/u, '')
    .split(/(?<!\\)\|/u)
    .map((cell) => cell.trim())

/** The Markdown of a Storybook page: the text of each `<Markdown>{"…"}</Markdown>` block. */
const mdxMarkdown = (text) =>
  [...text.matchAll(MDX_MARKDOWN)]
    .map(([, literal]) => JSON.parse(literal))
    .join('\n\n')

/**
 * The code panels of `text`: its fenced code blocks, or, for a Storybook
 * stories file, the source strings of its `componentDocs`. Each is
 * `{ panel, code }`; `panel` names it for a message. Table rows outside fences
 * are returned as `rows`.
 */
function readOutput(text, isStories) {
  const panels = []
  const rows = []
  if (isStories) {
    for (const line of text.split('\n')) {
      const match = STORY_SOURCE.exec(line)
      if (match) {
        panels.push({
          panel: `Storybook story ${match[1]} source`,
          code: JSON.parse(match[2]),
        })
      }
    }
    return { panels, rows }
  }
  let open
  for (const line of text.split('\n')) {
    const fence = FENCE.exec(line)
    if (open) {
      if (
        fence &&
        fence[1][0] === open.marker[0] &&
        fence[1].length >= open.marker.length &&
        fence[2].trim() === ''
      ) {
        panels.push({ panel: open.panel, code: open.lines.join('\n') })
        open = undefined
      } else {
        open.lines.push(line)
      }
    } else if (fence) {
      const language = fence[2].trim().split(/\s+/u)[0]
      open = {
        marker: fence[1],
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
function tableHeaders(lines) {
  const headers = []
  for (let at = 0; at + 1 < lines.length; at += 1) {
    if (
      lines[at].includes('|') &&
      lines[at + 1].includes('|') &&
      DELIMITER.test(lines[at + 1]) &&
      lines[at + 1].includes('-')
    ) {
      headers.push(cellsOf(lines[at]))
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
 * @param {object} input
 * @param {string} input.file The output file, for the messages.
 * @param {string} input.slug The page's slug.
 * @param {string} input.text The rendered output.
 * @param {Iterable<string>} input.internalClasses The classes the styles
 *   package's internal stylesheets define.
 * @returns {string[]}
 */
export function reactOnlyOutputProblems({ file, slug, text, internalClasses }) {
  const problems = []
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
export function selectorClasses(css) {
  const classes = new Set()
  const rules = css
    .replace(/\/\*[\s\S]*?\*\//gu, '')
    .replace(/(["'])(?:\\.|(?!\1)[^\\])*\1/gu, '""')
    .replace(/@[\w-]+[^;{}]*;/gu, '')
  for (const [, prelude] of rules.matchAll(/([^{}]+)\{/gu)) {
    if (prelude.trim().startsWith('@')) continue
    for (const [, name] of prelude.matchAll(/\.(-?[_a-z][\w-]*)/giu)) {
      classes.add(name)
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
 * @param {Iterable<[string, string]>} internalCss Each internal stylesheet's
 *   page slug and CSS text.
 * @param {Iterable<string>} publicCss The CSS text of every public stylesheet.
 * @returns {Map<string, Set<string>>}
 */
export function internalClassesBySlug(internalCss, publicCss) {
  const bySlug = new Map()
  for (const [slug, css] of internalCss) {
    const defined = bySlug.get(slug) ?? new Set()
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
