import type {
  AdvancedFilterScalar,
  AdvancedFilterSection,
  AdvancedFilterValue,
  AdvancedFilterValues,
} from './types'

export function isActiveAdvancedFilterValue(
  value: AdvancedFilterValue | undefined,
): boolean {
  if (value === undefined || value === null) return false
  if (Array.isArray(value)) return value.length > 0
  return value !== '' && value !== false
}

/** Count active criteria the same way the modal badge does. */
export function countActiveAdvancedFilters(
  values: AdvancedFilterValues,
  sections: AdvancedFilterSection[],
): number {
  let count = 0

  for (const section of sections) {
    for (const field of section.fields) {
      switch (field.type) {
        case 'multi-select': {
          const current = Array.isArray(values[field.key])
            ? (values[field.key] as AdvancedFilterScalar[])
            : []
          count += current.length
          break
        }
        case 'single-select':
        case 'select':
        case 'text':
        case 'boolean': {
          if (isActiveAdvancedFilterValue(values[field.key])) count += 1
          break
        }
        case 'date-range':
        case 'number-range': {
          if (
            isActiveAdvancedFilterValue(values[field.fromKey]) ||
            isActiveAdvancedFilterValue(values[field.toKey])
          ) {
            count += 1
          }
          break
        }
      }
    }
  }

  return count
}
