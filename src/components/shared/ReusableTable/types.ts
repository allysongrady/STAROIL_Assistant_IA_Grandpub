import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import type { ExportColumn } from './Exporter'

export type ReusableTableRowId = string | number

export interface ReusableTableColumn<T> {
  /** Clé unique, aussi utilisée comme clé de données par défaut. */
  key: string
  header: ReactNode
  /** Valeur brute utilisée par le tri/la recherche. */
  accessor?: (row: T) => unknown
  /** Rendu personnalisé de la cellule. */
  render?: (row: T) => ReactNode
  sortable?: boolean
  /** Classes appliquées à l'en-tête et à la cellule. */
  className?: string
}

export interface ReusableTableFilterOption {
  label: ReactNode
  value: string | number | boolean
}

export interface ReusableTableFilter {
  key: string
  label: ReactNode
  options: ReusableTableFilterOption[]
}

/** Filtre « select » contrôlé par la page, rendu dans la toolbar du tableau. */
export interface ReusableTableSelectFilter {
  key: string
  label: ReactNode
  value: string
  options: ReusableTableFilterOption[]
  allValue?: string
  allLabel?: ReactNode
  onChange: (value: string) => void
}

export interface ReusableTableRowAction<T> {
  label: ReactNode
  icon?: LucideIcon
  onClick: (row: T) => void
  destructive?: boolean
}

export interface ReusableTableLabels {
  results?: (count: number) => string
  rowsPerPage?: string
  action?: string
  sort?: string
}

/** Le tableau reçoit un tableau déjà résolu par la page. */
export type ReusableTableData<T> = readonly T[]

/** Pagination contrôlée (serveur) ; sans elle, la pagination est locale. */
export interface ReusableTablePaginationControl {
  page: number
  pageSize: number
  total: number
  onPageChange: (page: number) => void
  onPageSizeChange?: (size: number) => void
}

export interface ReusableTableProps<T> {
  columns: ReusableTableColumn<T>[]
  data: ReusableTableData<T>
  rowKey?: string

  /* Recherche locale, ou contrôlée si `onSearchChange` est fournie */
  searchable?: boolean
  searchKeys?: string[]
  searchPlaceholder?: string
  searchValue?: string
  onSearchChange?: (value: string) => void

  /* Filtres locaux (chips) */
  filters?: ReusableTableFilter[]

  /* Filtres « select » contrôlés par la page (mode serveur) */
  selectFilters?: ReusableTableSelectFilter[]

  /* Export */
  onExport?: (rows: T[], selectedRows: T[]) => void
  exportLabel?: string
  exportRows?: readonly T[]
  exportColumns?: ExportColumn<T>[]
  exportFilename?: string

  /* Actions par ligne */
  rowActions?: ReusableTableRowAction<T>[] | ((row: T) => ReusableTableRowAction<T>[])
  onRowClick?: (row: T) => void

  /* Sélection locale */
  selectable?: boolean
  onSelectionChange?: (rows: T[]) => void

  /* Pagination locale, ou contrôlée si `pagination` est fournie */
  pageSizeOptions?: number[]
  initialPageSize?: number
  pagination?: ReusableTablePaginationControl

  /* Tri contrôlé (serveur) : chaîne DRF-like, ex. « -date_transaction » */
  sort?: string | null
  onSortChange?: (sort: string | null) => void

  /* États et présentation */
  loading?: boolean
  emptyMessage?: string
  error?: unknown
  errorMessage?: string
  errorTitle?: string
  onRetry?: () => void
  className?: string
  labels?: ReusableTableLabels

  /* Contenus complémentaires (chips, vue calendrier, boutons…) */
  banner?: ReactNode
  content?: ReactNode
  toolbarActions?: ReactNode
}
