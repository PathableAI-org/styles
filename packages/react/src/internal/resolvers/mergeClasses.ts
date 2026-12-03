/**
 * Composes class strings in order: component classes first, then the
 * consumer className.
 *
 * Each source may be a string, `undefined`, or `null`. Empty/undefined/null
 * sources are filtered out. Returns `undefined` when all sources are empty.
 *
 * Example:
 *   mergeClasses("pathable-card", consumerClassName)
 *   // → "pathable-card my-custom"
 */
export function mergeClasses(
  ...sources: (string | undefined | null)[]
): string | undefined {
  const filtered = sources.filter(
    (s): s is string => typeof s === 'string' && s.length > 0,
  )
  return filtered.length > 0 ? filtered.join(' ') : undefined
}
