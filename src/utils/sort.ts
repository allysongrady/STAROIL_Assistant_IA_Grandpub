// Utility helpers: locale-aware ordering for select options and lists.
//
// Reference data (cities, group names, nomenclature codes, people, …) must
// always render alphabetically so long dropdowns stay scannable. These helpers
// centralize the comparison: French, case-insensitive, numeric-aware.

/** French, case-insensitive, numeric-aware string comparison. */
export function compareLabels(a: string, b: string): number {
  return a.localeCompare(b, 'fr', { sensitivity: 'base', numeric: true })
}

/**
 * Non-mutating sort of `items` by the display string returned from `select`.
 * Items with an empty label sort last.
 */
export function sortByLabel<T>(items: readonly T[], select: (item: T) => string): T[] {
  return [...items].sort((x, y) => {
    const a = select(x)
    const b = select(y)
    if (!a) return 1
    if (!b) return -1
    return compareLabels(a, b)
  })
}
