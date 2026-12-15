/**
 * ReusableTable : source unique pour tous les data tables du projet.
 *
 * Dépendances : react, lucide-react, Tailwind CSS (aucune lib de composants requise).
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Download,
  MoreVertical,
  PlusCircle,
  Search,
} from 'lucide-react'
import { Exporter } from './Exporter'
import type { ReusableTableProps, ReusableTableRowId } from './types'
import { compareValues, cx, getPages, getRowValue, getValue } from './utils'

export { StatusBadge, TagBadge, UserCell } from './cells'
export type { ReusableTableTone } from './cells'

/* ------------------------------------------------------------------ */
/* Popover minimal : trigger({open, toggle}) + panneau flottant        */
/* ------------------------------------------------------------------ */

interface PopoverProps {
  trigger: (args: { open: boolean; toggle: () => void }) => ReactNode
  children: (args: { close: () => void }) => ReactNode
  align?: 'left' | 'right'
  width?: number
}

function Popover({ trigger, children, align = 'left', width = 224 }: PopoverProps) {
  const [open, setOpen] = useState(false)
  const [position, setPosition] = useState({ top: 0, left: 0 })
  const anchorRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  const updatePosition = useCallback(() => {
    const anchor = anchorRef.current
    if (!anchor) return

    const rect = anchor.getBoundingClientRect()
    const panelHeight = panelRef.current?.offsetHeight ?? 240
    const rawLeft = align === 'right' ? rect.right - width : rect.left
    const left = Math.min(Math.max(8, rawLeft), Math.max(8, window.innerWidth - width - 8))
    const below = rect.bottom + 6
    const top =
      below + panelHeight > window.innerHeight - 8
        ? Math.max(8, rect.top - panelHeight - 6)
        : below

    setPosition({ top, left })
  }, [align, width])

  useLayoutEffect(() => {
    if (open) updatePosition()
  }, [open, updatePosition])

  useEffect(() => {
    if (!open) return
    window.addEventListener('scroll', updatePosition, true)
    window.addEventListener('resize', updatePosition)
    return () => {
      window.removeEventListener('scroll', updatePosition, true)
      window.removeEventListener('resize', updatePosition)
    }
  }, [open, updatePosition])

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node
      if (anchorRef.current?.contains(target) || panelRef.current?.contains(target)) return
      setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  return (
    <div ref={anchorRef} className="relative">
      {trigger({ open, toggle: () => setOpen((current) => !current) })}
      {open &&
        createPortal(
          <div
            ref={panelRef}
            style={{ position: 'fixed', top: position.top, left: position.left, width }}
            className="z-[100] rounded-lg border border-gray-200 bg-white p-1 shadow-lg dark:border-border dark:bg-card"
          >
            {children({ close: () => setOpen(false) })}
          </div>,
          document.body,
        )}
    </div>
  )
}

function Checkbox({
  checked,
  indeterminate,
  onChange,
  label,
}: {
  checked: boolean
  indeterminate?: boolean
  onChange: () => void
  label: string
}) {
  const ref = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (ref.current) ref.current.indeterminate = Boolean(indeterminate)
  }, [indeterminate])

  return (
    <input
      ref={ref}
      type="checkbox"
      aria-label={label}
      checked={checked}
      onChange={onChange}
      className="h-3.5 w-3.5 cursor-pointer rounded border-gray-300 accent-red-600"
    />
  )
}

const pageBtn =
  'inline-flex h-8 min-w-8 items-center justify-center rounded-md border border-gray-200 bg-white px-2 text-sm text-gray-700 transition-colors hover:bg-gray-50 disabled:pointer-events-none disabled:opacity-40 dark:border-border dark:bg-card dark:text-foreground dark:hover:bg-accent'

type SortState = { key: string; dir: 'asc' | 'desc' } | null

function parseSort(value?: string | null): SortState {
  if (!value) return null
  const descending = value.startsWith('-')
  const key = descending ? value.slice(1) : value
  return key ? { key, dir: descending ? 'desc' : 'asc' } : null
}

/* ------------------------------------------------------------------ */
/* Composant principal                                                 */
/* ------------------------------------------------------------------ */

export default function ReusableTable<T>({
  columns,
  data = [],
  rowKey = 'id',

  // Recherche (locale ou contrôlée par la page)
  searchable = true,
  searchKeys,
  searchPlaceholder = 'Rechercher…',
  searchValue,
  onSearchChange,

  // Filtres (chips locaux + selects contrôlés)
  filters = [],
  selectFilters = [],

  // Export
  onExport,
  exportLabel = 'Exporter',
  exportRows,
  exportColumns,
  exportFilename,

  // Actions
  rowActions,
  onRowClick,

  // Sélection
  selectable = true,
  onSelectionChange,

  // Pagination (locale ou contrôlée par la page)
  pageSizeOptions = [10, 15, 25, 50],
  initialPageSize = 15,
  pagination,

  // Tri (local ou contrôlé par la page)
  sort,
  onSortChange,

  // Divers
  loading = false,
  emptyMessage = 'Aucune donnée à afficher pour le moment.',
  error,
  errorMessage,
  errorTitle = 'Erreur de chargement',
  onRetry,
  className,
  labels = {},
  banner,
  content,
  toolbarActions,
}: ReusableTableProps<T>) {
  const L = {
    results: (count: number) =>
      count === 1 ? '1 résultat' : `${count.toLocaleString('fr-FR')} résultats`,
    rowsPerPage: 'Lignes par page',
    action: 'Action',
    sort: 'Trier',
    ...labels,
  }

  const [query, setQuery] = useState('')
  const [active, setActive] = useState<Record<string, Set<string | number | boolean>>>({})
  const [localSort, setLocalSort] = useState<SortState>(null)
  const [pageSize, setPageSize] = useState(initialPageSize)
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<Set<ReusableTableRowId>>(new Set())

  const isServerPagination = pagination !== undefined
  const isSortControlled = onSortChange !== undefined
  const isSearchControlled = onSearchChange !== undefined

  const activeSort = useMemo(
    () => (isSortControlled ? parseSort(sort) : localSort),
    [isSortControlled, localSort, sort],
  )
  const sortKey = activeSort ? `${activeSort.dir}:${activeSort.key}` : ''

  const idOf = (row: T) => getRowValue(row, rowKey)

  /* ---------- pipeline : filtre → recherche → tri → page ---------- */
  const processed = useMemo(() => {
    let rows: readonly T[] = data

    for (const filter of filters) {
      const values = active[filter.key]
      if (values?.size) {
        rows = rows.filter((row) =>
          values.has((row as Record<string, unknown>)[filter.key] as string | number | boolean),
        )
      }
    }

    const normalizedQuery = query.trim().toLocaleLowerCase('fr')
    if (normalizedQuery) {
      const columnsToSearch = searchKeys
        ? columns.filter((column) => searchKeys.includes(column.key))
        : columns
      rows = rows.filter((row) =>
        columnsToSearch.some((column) =>
          String(getValue(row, column) ?? '')
            .toLocaleLowerCase('fr')
            .includes(normalizedQuery),
        ),
      )
    }

    if (activeSort) {
      const column = columns.find((item) => item.key === activeSort.key)
      if (column) {
        rows = [...rows].sort((a, b) => {
          const result = compareValues(getValue(a, column), getValue(b, column))
          return activeSort.dir === 'asc' ? result : -result
        })
      }
    }

    return rows
  }, [active, activeSort, columns, data, filters, query, searchKeys])

  const effectivePageSize = isServerPagination ? pagination!.pageSize : pageSize
  const total = isServerPagination ? pagination!.total : processed.length
  const pageCount = Math.max(1, Math.ceil(total / effectivePageSize))
  const current = Math.min(isServerPagination ? pagination!.page : page, pageCount)
  const from = total === 0 ? 0 : (current - 1) * effectivePageSize + 1
  const to = Math.min(current * effectivePageSize, total)
  const pageRows = isServerPagination
    ? processed
    : processed.slice((current - 1) * effectivePageSize, current * effectivePageSize)

  // Revenir à la page 1 quand le jeu de résultats change (mode local uniquement).
  // `searchValue` / `controlledFilterKey` couvrent le mode contrôlé sans remonter
  // le composant (ce qui ferait perdre le focus du champ de recherche).
  const controlledFilterKey = selectFilters
    .map((filter) => `${filter.key}:${filter.value}`)
    .join('|')

  useEffect(() => {
    if (!isServerPagination) setPage(1)
  }, [active, controlledFilterKey, isServerPagination, pageSize, query, searchValue, sortKey])

  /* ---------- sélection ---------- */
  const pageIds = pageRows.map(idOf)
  const allOnPage = pageIds.length > 0 && pageIds.every((id) => selected.has(id))
  const someOnPage = pageIds.some((id) => selected.has(id))
  const selectedRows = data.filter((row) => selected.has(idOf(row)))

  const updateSelected = (next: Set<ReusableTableRowId>) => {
    setSelected(next)
    onSelectionChange?.(data.filter((row) => next.has(idOf(row))))
  }

  const toggleAll = () => {
    const next = new Set(selected)
    pageIds.forEach((id) => (allOnPage ? next.delete(id) : next.add(id)))
    updateSelected(next)
  }

  const toggleOne = (id: ReusableTableRowId) => {
    const next = new Set(selected)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    updateSelected(next)
  }

  /* ---------- filtres ---------- */
  const toggleFilter = (key: string, value: string | number | boolean) =>
    setActive((previous) => {
      const values = new Set(previous[key] ?? [])
      if (values.has(value)) values.delete(value)
      else values.add(value)
      return { ...previous, [key]: values }
    })

  const clearFilter = (key: string) => setActive((previous) => ({ ...previous, [key]: new Set() }))

  /* ---------- pagination / tri : local ou contrôlé ---------- */
  const goToPage = (target: number) => {
    const next = Math.min(Math.max(1, target), pageCount)
    if (isServerPagination) pagination!.onPageChange(next)
    else setPage(next)
  }

  const changePageSize = (size: number) => {
    if (isServerPagination) {
      pagination!.onPageSizeChange?.(size)
      pagination!.onPageChange(1)
    } else {
      setPageSize(size)
      setPage(1)
    }
  }

  const applySort = (next: { key: string; dir: 'asc' | 'desc' } | null) => {
    if (isSortControlled) {
      onSortChange!(next ? `${next.dir === 'asc' ? '' : '-'}${next.key}` : null)
    } else {
      setLocalSort(next)
    }
  }

  const sortableColumns = columns.filter((column) => column.sortable)
  const hasActions = Boolean(rowActions)
  const colCount = columns.length + (selectable ? 1 : 0) + (hasActions ? 1 : 0)
  const hasFileExport = Boolean(exportColumns && exportFilename)
  const hasError = Boolean(error)
  const exportableRows = (exportRows ?? processed) as T[]

  return (
    <div
      className={cx(
        'min-w-0 max-w-full overflow-hidden rounded-xl border border-gray-200 bg-white text-sm text-gray-900 shadow-sm dark:border-border dark:bg-card dark:text-foreground',
        className,
      )}
    >
      {/* ------------------------- Toolbar ------------------------- */}
      <div className="flex flex-wrap items-center gap-2 px-4 py-3">
        {searchable && !hasError && (
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-4 w-4  text-gray-400" />
            <input
              value={isSearchControlled ? (searchValue ?? '') : query}
              onChange={(event) =>
                isSearchControlled
                  ? onSearchChange!(event.target.value)
                  : setQuery(event.target.value)
              }
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className="h-8 w-64 rounded-lg border border-gray-200 bg-white pl-8 pr-3 text-sm placeholder:text-gray-400 hover:outline-none focus:border-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-200 focus-visible:outline-none dark:border-input dark:bg-card dark:text-foreground dark:placeholder:text-muted-foreground"
            />
          </div>
        )}

        {!hasError &&
          selectFilters.map((filter) => (
            <select
              key={filter.key}
              value={filter.value}
              onChange={(event) => filter.onChange(event.target.value)}
              aria-label={typeof filter.label === 'string' ? filter.label : undefined}
              className="h-8 rounded-lg border border-gray-200 bg-white px-2.5 text-sm text-gray-900 hover:outline-none focus:border-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-200 focus-visible:outline-none dark:border-input dark:bg-card dark:text-foreground"
            >
              <option value={filter.allValue ?? 'all'}>{filter.allLabel ?? 'Tous'}</option>
              {filter.options.map((option) => (
                <option key={String(option.value)} value={String(option.value)}>
                  {option.label}
                </option>
              ))}
            </select>
          ))}

        {!hasError &&
          filters.map((filter) => {
            const values = active[filter.key] ?? new Set<string | number | boolean>()
            return (
              <Popover
                key={filter.key}
                trigger={({ toggle }) => (
                  <button
                    type="button"
                    onClick={toggle}
                    className={cx(
                      'inline-flex h-8 items-center gap-1.5 rounded-lg border border-dashed px-2.5 text-sm font-medium transition-colors hover:bg-gray-50 focus:outline-none focus-visible:outline-none dark:hover:bg-accent',
                      values.size
                        ? 'border-red-300 text-gray-900 dark:text-foreground'
                        : 'border-gray-300 text-gray-900 dark:border-border dark:text-foreground',
                    )}
                  >
                    <PlusCircle className="h-4 w-4 text-gray-500" />
                    {filter.label}
                    {values.size > 0 && (
                      <span className="rounded bg-red-50 px-1.5 text-xs font-semibold text-red-700 dark:bg-red-950/60 dark:text-red-300">
                        {values.size}
                      </span>
                    )}
                  </button>
                )}
              >
                {() => (
                  <>
                    <ul className="max-h-64 overflow-auto">
                      {filter.options.map((option) => {
                        const isActive = values.has(option.value)
                        return (
                          <li key={String(option.value)}>
                            <button
                              type="button"
                              onClick={() => toggleFilter(filter.key, option.value)}
                              className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-gray-50 dark:hover:bg-accent"
                            >
                              <span
                                className={cx(
                                  'flex h-4 w-4 items-center justify-center rounded border',
                                  isActive
                                    ? 'border-red-600 bg-red-600 text-white'
                                    : 'border-gray-300 dark:border-border',
                                )}
                              >
                                {isActive && <Check className="h-3 w-3" />}
                              </span>
                              {option.label}
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                    {values.size > 0 && (
                      <button
                        type="button"
                        onClick={() => clearFilter(filter.key)}
                        className="mt-1 w-full rounded-md border-t border-gray-100 px-2 py-1.5 text-center text-xs font-medium text-gray-600 hover:bg-gray-50 dark:border-border dark:text-foreground dark:hover:bg-accent"
                      >
                        Effacer le filtre
                      </button>
                    )}
                  </>
                )}
              </Popover>
            )
          })}

        <span className="text-sm text-gray-500 dark:text-muted-foreground">{L.results(total)}</span>

        <div className="ml-auto flex items-center gap-2">
          {toolbarActions}
          {onExport && (
            <button
              type="button"
              onClick={() => onExport([...processed], selectedRows)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-red-600 px-3 text-sm font-medium text-white shadow-sm transition-colors hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-300"
            >
              <Download className="h-4 w-4" />
              {exportLabel}
            </button>
          )}

          {!onExport && hasFileExport && exportColumns && exportFilename && (
            <Exporter
              rows={exportableRows}
              columns={exportColumns}
              filename={exportFilename}
              label={exportLabel}
            />
          )}

          {sortableColumns.length > 0 && !hasError && (
            <Popover
              align="right"
              width={208}
              trigger={({ toggle }) => (
                <button
                  type="button"
                  onClick={toggle}
                  aria-label={L.sort}
                  className={cx(
                    'inline-flex h-8 w-8 items-center justify-center rounded-lg border bg-white hover:bg-gray-50 focus:outline-none focus-visible:outline-none dark:bg-card dark:hover:bg-accent',
                    activeSort ? 'border-red-300 text-red-600' : 'border-gray-200 text-gray-700 dark:border-border dark:text-foreground',
                  )}
                >
                  <ArrowUpDown className="h-4 w-4" />
                </button>
              )}
            >
              {({ close }) => (
                <ul>
                  {sortableColumns.map((column) => {
                    const isActive = activeSort?.key === column.key
                    return (
                      <li key={column.key}>
                        <button
                          type="button"
                          onClick={() => {
                            applySort(
                              !isActive
                                ? { key: column.key, dir: 'asc' }
                                : activeSort?.dir === 'asc'
                                  ? { key: column.key, dir: 'desc' }
                                  : null,
                            )
                            if (isActive && activeSort?.dir === 'desc') close()
                          }}
                          className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left hover:bg-gray-50 dark:hover:bg-accent"
                        >
                          <span className={isActive ? 'font-medium' : ''}>{column.header}</span>
                          {isActive &&
                            (activeSort?.dir === 'asc' ? (
                              <ArrowUp className="h-3.5 w-3.5 text-red-600" />
                            ) : (
                              <ArrowDown className="h-3.5 w-3.5 text-red-600" />
                            ))}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </Popover>
          )}
        </div>
      </div>

      {banner}

      {/* --------------------------- Table --------------------------- */}
      {content !== undefined && !hasError ? (
        <div className="px-4 py-3">{content}</div>
      ) : (
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="bg-gray-50 text-gray-500 dark:bg-muted/60 dark:text-muted-foreground">
              {selectable && (
                <th className="w-10 py-2.5 pl-4 pr-0 font-normal">
                  <Checkbox
                    label="Tout sélectionner"
                    checked={allOnPage}
                    indeterminate={!allOnPage && someOnPage}
                    onChange={toggleAll}
                  />
                </th>
              )}
              {columns.map((column) => (
                <th
                  key={column.key}
                  className={cx(
                    'whitespace-nowrap px-3 py-2.5 font-normal first:pl-4',
                    column.className,
                  )}
                >
                  {column.header}
                </th>
              ))}
              {hasActions && (
                <th className="w-16 whitespace-nowrap px-4 py-2.5 text-right font-normal">
                  {L.action}
                </th>
              )}
            </tr>
          </thead>

          <tbody>
            {hasError ? (
              <tr className="border-t border-gray-100 dark:border-border">
                <td colSpan={colCount} className="px-4 py-12 text-center">
                  <p className="font-medium">{errorTitle}</p>
                  {errorMessage && (
                    <p className="mt-1 text-sm text-gray-500 dark:text-muted-foreground">{errorMessage}</p>
                  )}
                  {onRetry && (
                    <button
                      type="button"
                      onClick={onRetry}
                      className="mt-3 rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-medium hover:bg-gray-50 dark:border-border dark:hover:bg-accent"
                    >
                      Réessayer
                    </button>
                  )}
                </td>
              </tr>
            ) : loading ? (
              Array.from({ length: 6 }).map((_, index) => (
                <tr key={index} className="border-t border-gray-100 dark:border-border">
                  <td colSpan={colCount} className="px-4 py-3">
                    <div className="h-4 animate-pulse rounded bg-gray-100 dark:bg-muted" />
                  </td>
                </tr>
              ))
            ) : pageRows.length === 0 ? (
              <tr className="border-t border-gray-100 dark:border-border">
                <td
                  colSpan={colCount}
                  className="px-4 py-12 text-center text-gray-500 dark:text-muted-foreground"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              pageRows.map((row) => {
                const id = idOf(row)
                const isSelected = selected.has(id)
                const actions =
                  typeof rowActions === 'function' ? rowActions(row) : rowActions

                return (
                  <tr
                    key={String(id)}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={cx(
                      'border-t border-gray-100 transition-colors hover:bg-gray-50/70 dark:border-border dark:hover:bg-accent/50',
                      isSelected && 'bg-red-50/40 dark:bg-red-950/20',
                      onRowClick && 'cursor-pointer',
                    )}
                  >
                    {selectable && (
                      <td
                        className="w-10 py-2.5 pl-4 pr-0"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <Checkbox
                          label={`Sélectionner ${String(id)}`}
                          checked={isSelected}
                          onChange={() => toggleOne(id)}
                        />
                      </td>
                    )}
                    {columns.map((column) => (
                      <td
                        key={column.key}
                        className={cx(
                          'whitespace-nowrap px-3 py-2.5 first:pl-4',
                          column.className,
                        )}
                      >
                        {column.render ? column.render(row) : (getValue(row, column) as ReactNode)}
                      </td>
                    ))}
                    {hasActions && (
                      <td
                        className="px-4 py-2.5 text-right"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <Popover
                          align="right"
                          width={176}
                          trigger={({ toggle }) => (
                            <button
                              type="button"
                              onClick={toggle}
                              aria-label={L.action}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-gray-700 hover:bg-gray-100 dark:text-foreground dark:hover:bg-accent"
                            >
                              <MoreVertical className="h-4 w-4" />
                            </button>
                          )}
                        >
                          {({ close }) => (
                            <ul className="text-left">
                              {(actions ?? []).map((action, index) => {
                                const Icon = action.icon
                                return (
                                  <li key={index}>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        action.onClick(row)
                                        close()
                                      }}
                                      className={cx(
                                        'flex w-full items-center gap-2 rounded-md px-2 py-1.5 hover:bg-gray-50 dark:hover:bg-accent',
                                        action.destructive && 'text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40',
                                      )}
                                    >
                                      {Icon && <Icon className="h-4 w-4" />}
                                      {action.label}
                                    </button>
                                  </li>
                                )
                              })}
                            </ul>
                          )}
                        </Popover>
                      </td>
                    )}
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
      )}

      {/* ------------------------- Footer ------------------------- */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 px-4 py-3 dark:border-border">
        <div className="flex items-center gap-2 text-gray-500 dark:text-muted-foreground">
          <span>{L.rowsPerPage}</span>
          <div className="relative">
            <select
              value={effectivePageSize}
              onChange={(event) => changePageSize(Number(event.target.value))}
              className="h-8 appearance-none rounded-md border border-gray-200 bg-white pl-3 pr-8 text-sm text-gray-900 hover:outline-none focus:outline-none focus:ring-2 focus:ring-gray-200 focus-visible:outline-none dark:border-input dark:bg-card dark:text-foreground"
            >
              {pageSizeOptions.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
          </div>
        </div>

        <nav className="flex items-center gap-1" aria-label="Pagination">
          <button
            className={pageBtn}
            disabled={current === 1}
            onClick={() => goToPage(1)}
            aria-label="Première page"
          >
            <ChevronsLeft className="h-4 w-4" />
          </button>
          <button
            className={pageBtn}
            disabled={current === 1}
            onClick={() => goToPage(current - 1)}
            aria-label="Page précédente"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          {getPages(current, pageCount).map((item, index) =>
            item === '…' ? (
              <span key={`ellipsis-${index}`} className={cx(pageBtn, 'pointer-events-none')}>
                …
              </span>
            ) : (
              <button
                key={item}
                onClick={() => goToPage(item)}
                aria-current={item === current ? 'page' : undefined}
                className={cx(
                  pageBtn,
                  item === current &&
                    'border-red-200 bg-red-50 font-medium text-red-700 hover:bg-red-50 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300',
                )}
              >
                {item}
              </button>
            ),
          )}
          <button
            className={pageBtn}
            disabled={current === pageCount}
            onClick={() => goToPage(current + 1)}
            aria-label="Page suivante"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            className={pageBtn}
            disabled={current === pageCount}
            onClick={() => goToPage(pageCount)}
            aria-label="Dernière page"
          >
            <ChevronsRight className="h-4 w-4" />
          </button>
        </nav>

        <span className="text-gray-500 dark:text-muted-foreground">
          {from}-{to} de {total}
        </span>
      </div>
    </div>
  )
}
