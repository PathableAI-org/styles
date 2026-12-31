import postcss from 'postcss'
import selectorParser from 'postcss-selector-parser'

const list = (value: unknown): ReadonlyArray<unknown> =>
  Array.isArray(value) ? value : []

/**
 * The PathAble utility classes in compiled utilities CSS: classes that begin
 * `pathable-`, with an optional `<state>:` prefix, in a selector outside any
 * pseudo-class argument, so `.pathable-button` inside `:not(:where(...))` is a
 * component class and does not count.
 */
export function readUtilityClasses(css: string): Set<string> {
  return new Set(
    [...readSelectorClasses(css)].filter((name) =>
      /^(?:[a-z-]+:)?pathable-/u.test(name),
    ),
  )
}

/**
 * Every class in a selector of `css` outside any pseudo-class argument,
 * unescaped, so `.mobile-lg\:grid-col-6` reads as `mobile-lg:grid-col-6`.
 */
export function readSelectorClasses(css: string): Set<string> {
  const classes = new Set<string>()
  postcss.parse(css).walkRules((rule) => {
    selectorParser((selectors) => {
      selectors.walkClasses((node) => {
        if (node.parent?.parent?.type === 'pseudo') return
        classes.add(node.value)
      })
    }).processSync(rule.selector)
  })
  return classes
}

/**
 * The patterns the pages declare for PathAble utility classes: every entry of
 * a page's `classes` that contains `pathable-`. `<name>` matches `[a-z0-9-]+`.
 */
export function utilityPatterns(
  pages: ReadonlyArray<{
    readonly data?: Record<string, unknown> | undefined
  }>,
): Array<RegExp> {
  return pages
    .flatMap((page) => list(page.data?.['classes']))
    .filter(
      (entry): entry is string =>
        typeof entry === 'string' && entry.includes('pathable-'),
    )
    .map(
      (entry) =>
        new RegExp(
          `^${entry
            .split(/<[^>]+>/u)
            .map((part) => part.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&'))
            .join('[a-z0-9-]+')}$`,
          'u',
        ),
    )
}

/**
 * The classes among `cited` that are PathAble utility classes (in `utilities`)
 * no pattern declares.
 */
export const undeclaredUtilityClasses = (
  cited: Iterable<string>,
  utilities: ReadonlySet<string>,
  patterns: ReadonlyArray<RegExp>,
): Array<string> =>
  [...cited].filter(
    (name) =>
      utilities.has(name) && !patterns.some((pattern) => pattern.test(name)),
  )

export const undeclaredUtilityMessage = (name: string): string =>
  `.${name} is a PathAble utility class no page declares: a page may cite only a \`pathable-\` utility that a page's \`classes\` front matter declares`
