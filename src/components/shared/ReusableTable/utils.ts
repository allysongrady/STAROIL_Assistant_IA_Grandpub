import { useEffect } from 'react'
import type { RefObject } from 'react'
import type { ReusableTableColumn, ReusableTableRowId } from './types'

/** Petit helper de classes, identique à celui du design de référence. */
export const cx = (...classes: Array<string | false | null | undefined>) =>
  classes.filter(Boolean).join(' ')

/** Valeur brute d'une colonne : `accessor` ou `row[col.key]`. */
export function getValue<T>(row: T, col: Pick<ReusableTableColumn<T>, 'key' | 'accessor'>): unknown {
  if (col.accessor) return col.accessor(row)
  return (row as Record<string, unknown> | null | undefined)?.[col.key]
}

/** Identifiant d'une ligne, tel quel (string ou number). */
export function getRowValue<T>(row: T, key: string): ReusableTableRowId {
  return (row as Record<string, unknown>)[key] as ReusableTableRowId
}

/** Numéros de pages avec ellipses (1 … n-1 n+1 … total). */
export function getPages(current: number, total: number): Array<number | '…'> {
  if (total <= 5) return Array.from({ length: total }, (_, index) => index + 1)

  const pages: Array<number | '…'> = [1]
  const start = Math.max(2, current - 1)
  const end = Math.min(total - 1, current + 1)

  if (start > 2) pages.push('…')
  for (let index = start; index <= end; index += 1) pages.push(index)
  if (end < total - 1) pages.push('…')
  pages.push(total)

  return pages
}

/** Comparaison numérique quand c'est possible, sinon comparaison de chaînes. */
export function compareValues(a: unknown, b: unknown): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b
  return String(a ?? '').localeCompare(String(b ?? ''), 'fr', { numeric: true })
}

/** Fermeture d'un panneau au clic extérieur ou avec Échap. */
export function useClickOutside<T extends HTMLElement>(
  ref: RefObject<T | null>,
  handler: () => void,
) {
  useEffect(() => {
    const onDown = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) handler()
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') handler()
    }

    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [ref, handler])
}
