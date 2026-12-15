// List state for CRUD tables: page, page_size, search and sort, plus extra filters.
import { useMemo, useState } from 'react'
import type { ResourceListParams } from '@/services/mock'

export interface ListParamsState<T extends Record<string, unknown>> {
  page: number
  setPage: (page: number) => void
  pageSize: number
  setPageSize: (size: number) => void
  search: string
  setSearch: (value: string) => void
  sort: string | undefined
  setSort: (value: string | undefined) => void
  filters: T
  setFilters: React.Dispatch<React.SetStateAction<T>>
  params: ResourceListParams
  resetPage: () => void
}

export function useListParams<T extends Record<string, unknown>>(
  initialFilters: T,
  initialPageSize = 10,
): ListParamsState<T> {
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(initialPageSize)
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<string | undefined>(undefined)
  const [filters, setFilters] = useState<T>(initialFilters)

  const params = useMemo<ResourceListParams>(
    () => ({
      page,
      page_size: pageSize,
      search: search.trim() || undefined,
      sort,
      ...filters,
    }),
    [page, pageSize, search, sort, filters],
  )

  const resetPage = () => setPage(1)

  return {
    page,
    setPage,
    pageSize,
    setPageSize,
    search,
    setSearch,
    sort,
    setSort,
    filters,
    setFilters,
    params,
    resetPage,
  }
}
