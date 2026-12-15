// Mouvements de fidélité : chaque ligne est un gain (-) ou une consommation (+)
// de points rattaché à un compte et à un type de mouvement référentiel.
import { useMemo } from 'react'
import { ReusableTable, type ReusableTableColumn } from '@/components/shared'
import { Badge } from '@/components/ui/badge'
import { useListParams } from '@/hooks'
import { formatDateTime, formatPoints } from '@/utils'
import { useMouvementFideliteList, useTypeMouvementFideliteList } from '../hooks'

const TOUTES = { page_size: 100 }

function identifiantCourt(id: string): string {
  return `#${id.slice(0, 8)}`
}

export function MouvementsFidelitePage() {
  const { page, pageSize, search, setSearch, sort, setSort, resetPage, setPage, setPageSize } =
    useListParams<Record<string, never>>({})

  const { data, isLoading, isError, refetch } = useMouvementFideliteList({
    search: search.trim() || undefined,
    ordering: sort,
    page,
    page_size: pageSize,
  })
  const typesQuery = useTypeMouvementFideliteList(TOUTES)

  const types = useMemo(() => {
    const map = new Map<number, { code: string; description: string | null }>()
    for (const type of typesQuery.data?.results ?? []) {
      map.set(type.id, { code: type.code, description: type.description })
    }
    return map
  }, [typesQuery.data])

  const mouvements = data?.results ?? []
  const total = data?.count ?? 0

  const libelleType = (id: number) => types.get(id)?.code ?? `Type ${id}`

  const columns: ReusableTableColumn<(typeof mouvements)[number]>[] = [
    {
      key: 'compte',
      header: 'Compte',
      render: (mouvement) => (
        <span className="font-medium tabular-nums">{identifiantCourt(mouvement.compte)}</span>
      ),
    },
    {
      key: 'type_mouvement',
      header: 'Type',
      render: (mouvement) => (
        <Badge variant="secondary" className="rounded-sm">{libelleType(mouvement.type_mouvement)}</Badge>
      ),
    },
    {
      key: 'nb_points',
      header: 'Points',
      sortable: true,
      render: (mouvement) => (
        <span
          className={
            mouvement.nb_points < 0
              ? 'font-semibold tabular-nums text-destructive'
              : 'font-semibold tabular-nums text-primary'
          }
        >
          {mouvement.nb_points < 0 ? '' : '+'}
          {formatPoints(mouvement.nb_points)}
        </span>
      ),
    },
    {
      key: 'description',
      header: 'Description',
      className: 'hidden max-w-xs truncate lg:table-cell',
      render: (mouvement) => mouvement.description || '—',
    },
    {
      key: 'transaction',
      header: 'Transaction',
      className: 'hidden tabular-nums md:table-cell',
      render: (mouvement) => mouvement.transaction ? identifiantCourt(mouvement.transaction) : '—',
    },
    {
      key: 'created_at',
      header: 'Date',
      sortable: true,
      render: (mouvement) => <span className="text-xs">{formatDateTime(mouvement.created_at)}</span>,
    },
  ]

  return (
    <div className="space-y-4">
      <ReusableTable
        columns={columns}
        data={mouvements}
        rowKey="id"
        searchable
        searchValue={search}
        onSearchChange={(value) => {
          setSearch(value)
          resetPage()
        }}
        searchPlaceholder="Rechercher un mouvement…"
        selectable={false}
        sort={sort ?? null}
        onSortChange={(value) => {
          setSort(value ?? undefined)
          resetPage()
        }}
        pagination={{ total, page, pageSize, onPageChange: setPage, onPageSizeChange: setPageSize }}
        loading={isLoading}
        error={isError ? true : undefined}
        errorTitle="Impossible de charger les mouvements de fidélité"
        onRetry={() => void refetch()}
        emptyMessage="Aucun mouvement de fidélité pour le moment. Vos gains et dépenses de points apparaîtront ici."
        exportFilename="Mouvements fidélité"
        exportRows={mouvements}
        exportColumns={[
          { label: 'Compte', value: (mouvement) => identifiantCourt(mouvement.compte) },
          { label: 'Type', value: (mouvement) => libelleType(mouvement.type_mouvement) },
          { label: 'Points', value: (mouvement) => `${mouvement.nb_points < 0 ? '' : '+'}${formatPoints(mouvement.nb_points)}` },
          { label: 'Description', value: (mouvement) => mouvement.description || '—' },
          { label: 'Transaction', value: (mouvement) => mouvement.transaction ? identifiantCourt(mouvement.transaction) : '—' },
          { label: 'Date', value: (mouvement) => formatDateTime(mouvement.created_at) },
        ]}
      />
    </div>
  )
}
