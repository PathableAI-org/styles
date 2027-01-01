/**
 * The token rules: which custom properties are defined, which `var(--*)`
 * references resolve to none, and where `--pathable-color-*` may be declared.
 */

import { basename } from 'node:path'

/** One source file: its path and its text. */
export interface SourceFile {
  readonly file: string
  readonly content: string
}

/** A reference that resolves to no token, with the tokens closest to it. */
export interface UndefinedReference {
  readonly token: string
  readonly line: number
  readonly file: string
  readonly hasFallback: boolean
  readonly suggestions: ReadonlyArray<string>
}

function levenshtein(a: string, b: string): number {
  // One row of the distance table at a time.
  let previous = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const current = [i]
    for (let j = 1; j <= b.length; j++) {
      const diagonal = previous[j - 1] ?? 0
      current[j] =
        a[i - 1] === b[j - 1]
          ? diagonal
          : 1 + Math.min(previous[j] ?? 0, current[j - 1] ?? 0, diagonal)
    }
    previous = current
  }
  return previous[b.length] ?? 0
}

function suggest(
  token: string,
  definedTokens: ReadonlyArray<string>,
  max = 3,
): Array<string> {
  return definedTokens
    .map((d) => ({ token: d, dist: levenshtein(token, d) }))
    .sort((a, b) => a.dist - b.dist)
    .slice(0, max)
    .filter((d) => d.dist <= 5)
    .map((d) => d.token)
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** The text from `startIndex` to the brace that closes the block opened before it. */
function extractBraceBlock(content: string, startIndex: number): string {
  let depth = 1
  for (const match of content.slice(startIndex).matchAll(/[{}]/g)) {
    depth += match[0] === '{' ? 1 : -1
    if (depth === 0) {
      return content.slice(startIndex, startIndex + match.index)
    }
  }
  return content.slice(startIndex)
}

/**
 * The keys of a flat SCSS map like `$map: ( 'key1': value1, 'key2': value2 );`.
 * Counts parentheses, so that a value may call a function.
 */
function scssMapKeys(content: string, mapName: string): Set<string> {
  const startRe = new RegExp(`\\$${escapeRegex(mapName)}\\s*:\\s*\\(`, 's')
  const startM = startRe.exec(content)
  if (!startM) return new Set()

  const startIdx = startM.index + startM[0].length
  let depth = 1
  let endIdx = startIdx
  while (depth > 0 && endIdx < content.length) {
    if (content[endIdx] === '(') {
      depth++
    } else if (content[endIdx] === ')') {
      depth--
    }
    endIdx++
  }
  const cleaned = content
    .slice(startIdx, endIdx - 1)
    .replace(/\/\/.*$/gm, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')

  const pairs = cleaned.matchAll(/(['"]?)([a-zA-Z0-9_\-.]+)\1\s*:/g)
  return new Set(Array.from(pairs, (pair) => pair[2] ?? ''))
}

/**
 * A custom-property declaration: `--name:` not preceded by a word character,
 * hyphen, `&`, `}` or `(`, so a BEM modifier before a pseudo-class
 * (`.card--sm:hover`, `&--sm:hover`, `#{&}--sm:hover`) and an `@supports`
 * feature query (`(--x: y)`) are not mistaken for declarations. Interpolated
 * names (`--pathable-#{$x}:`) do not match, so token source files declare
 * each defined token with a literal name.
 * Callers strip comments first (see stripComments).
 */
const DECLARATION_PATTERN = /(?<![\w&}(-])(--[a-zA-Z0-9_-]+)\s*:/g

/**
 * Removes block comments and line comments, so prose such as
 * `// --space-2: unused` is not read as a declaration. A `//` only starts a
 * comment at the start of a line or after whitespace, which leaves URLs such
 * as `url(https://…)` intact.
 */
function stripComments(content: string): string {
  // One left-to-right pass, so a `/*` inside a line comment (or `//` inside a
  // block comment) does not start a second comment.
  return content.replace(
    /\/\*[\s\S]*?\*\/|(^|\s)\/\/.*$/gm,
    (match: string, lead: string) => (match.startsWith('/*') ? '' : lead),
  )
}

/**
 * The tokens the token source files declare in their `:root` and
 * `:where(:root)` blocks, sorted.
 */
export function definedTokensIn(
  contents: ReadonlyArray<string>,
): Array<string> {
  const tokens = new Set<string>()
  for (const content of contents) {
    const roots = content.matchAll(/(?::where\(\s*:root\s*\)|:root)\s*\{/g)
    for (const root of roots) {
      // Counts braces, so that an interpolation like #{...} stays inside.
      const block = stripComments(
        extractBraceBlock(content, root.index + root[0].length),
      )
      for (const match of block.matchAll(DECLARATION_PATTERN)) {
        tokens.add(match[1] ?? '')
      }
    }
  }
  return Array.from(tokens).sort()
}

/**
 * Finds `var(--*)` references across the whole file, so a reference that
 * Prettier wraps (`var(\n  --space-4\n)`) is still checked. The reported line
 * is the line of the token name.
 */
function findTokenReferences({ file, content }: SourceFile) {
  const varRe = /var\(\s*(--[a-zA-Z0-9_-]+)\s*([),])/g
  return Array.from(content.matchAll(varRe), (m) => {
    const token = m[1] ?? ''
    const tokenIndex = m.index + m[0].indexOf(token)
    return {
      token,
      line: content.slice(0, tokenIndex).split('\n').length,
      file,
      hasFallback: m[2] === ',',
    }
  })
}

/**
 * The custom properties declared anywhere in a file, such as component-scoped
 * properties set on a selector.
 */
export function extractDeclaredTokens(content: string): Set<string> {
  return new Set(
    Array.from(
      stripComments(content).matchAll(DECLARATION_PATTERN),
      (match) => match[1] ?? '',
    ),
  )
}

/**
 * Every `var(--*)` reference without a fallback that resolves to neither a
 * defined token nor a declared custom property.
 */
export function findUndefinedReferences(
  files: ReadonlyArray<SourceFile>,
  definedTokens: ReadonlyArray<string>,
  declaredTokens: ReadonlySet<string>,
): Array<UndefinedReference> {
  const definedSet = new Set(definedTokens)
  return files
    .flatMap(findTokenReferences)
    .filter(
      (ref) =>
        !definedSet.has(ref.token) &&
        !declaredTokens.has(ref.token) &&
        !ref.hasFallback,
    )
    .map((ref) => ({
      ...ref,
      suggestions: suggest(ref.token, definedTokens),
    }))
}

/**
 * What breaks the consolidated theme token rule: exactly one `:where(:root)`
 * block declares `--pathable-color-*` properties, it is in `_semantic.scss`,
 * no other file declares one, and `_semantic.scss` declares as many as its
 * `$semantic-colors` map has keys.
 *
 * `files` are every SCSS source file, each under the path to name it by, and
 * `semantic` is the text of `_semantic.scss`.
 */
export function colorTokenProblems(
  files: ReadonlyArray<SourceFile>,
  semantic: string,
): Array<string> {
  const colorBlockFiles: Array<string> = []
  const outside = new Set<string>()

  for (const { file, content } of files) {
    // Anywhere in the file, not just inside :root: a declaration nested under a
    // selector breaks the single-block rule too.
    if (basename(file) !== '_semantic.scss') {
      for (const match of content.matchAll(
        /--pathable-color-[a-z0-9-]+\s*:/g,
      )) {
        outside.add(match[0].replace(/\s*:\s*$/, '').trim())
      }
    }

    for (const root of content.matchAll(/:where\(\s*:root\s*\)\s*\{/g)) {
      const block = extractBraceBlock(content, root.index + root[0].length)
      if (/--pathable-color-[a-z0-9-]+\s*:/.test(block)) {
        colorBlockFiles.push(file)
      }
    }
  }

  const problems: Array<string> = []
  if (colorBlockFiles.length !== 1) {
    problems.push(
      `Expected exactly 1 :where(:root) block declaring --pathable-color-* tokens, found ${colorBlockFiles.length}.`,
    )
  }
  for (const file of colorBlockFiles) {
    if (basename(file) !== '_semantic.scss') {
      problems.push(
        `--pathable-color-* tokens must be declared only in _semantic.scss; found in ${file}.`,
      )
    }
  }
  if (outside.size > 0) {
    problems.push(
      `Found ${outside.size} --pathable-color-* declaration(s) outside _semantic.scss.`,
    )
  }

  // The map is the source of truth for the set of color tokens.
  const expected = scssMapKeys(semantic, 'semantic-colors').size
  const declared = new Set(
    Array.from(
      semantic.matchAll(/(--pathable-color-[a-z0-9-]+)\s*:/g),
      (match) => match[1],
    ),
  )
  if (declared.size !== expected) {
    problems.push(
      `_semantic.scss :where(:root) block declares ${declared.size} --pathable-color-* token(s); expected ${expected} from the $semantic-colors map.`,
    )
  }
  return problems
}
