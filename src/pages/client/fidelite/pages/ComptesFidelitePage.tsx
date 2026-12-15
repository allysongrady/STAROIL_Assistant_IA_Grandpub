// Comptes de fidélité de l'entreprise : solde de points par compte rattaché à un
// programme. Les programmes sont référencés par UUID, on affiche leur libellé.
import { useMemo } from 'react'
import { ReusableTable, type ReusableTableColumn } from '@/components/shared'
import { useListParams } from '@/hooks'
import { formatDateTime, formatPoints } from '@/utils'
import { useCompteFideliteList, useProgrammeFideliteList } from '../hooks'

const TOUTES = { page_size: 200 }

function identifiantCourt(id: string): string {
  return `#${id.slice(0, 8)}`
}

export function ComptesFidelitePage() {
  const { page, pageSize, search, setSearch, sort, setSort, resetPage, setPage, setPageSize } =
    useListParams<Record<string, never>>({})

  const { data, isLoading, isError, refetch } = useCompteFideliteList({
    search: search.trim() || undefined,
    ordering: sort,
    page,
    page_size: pageSize,
  })
  const programmesQuery = useProgrammeFideliteList(TOUTES)

  const nomsProgramme = useMemo(() => {
    const map = new Map<string, string>()
    for (const programme of programmesQuery.data?.results ?? []) {
      map.set(programme.id, programme.nom)
    }
    return map
  }, [programmesQuery.data])

  const comptes = data?.results ?? []
  const total = data?.count ?? 0

  const nomProgramme = (id: string) => nomsProgramme.get(id) ?? identifiantCourt(id)

  const columns: ReusableTableColumn<(typeof comptes)[number]>[] = [
    {
      key: 'id',
      header: 'Compte',
      render: (compte) => <span className="font-medium tabular-nums">{identifiantCourt(compte.id)}</span>,
    },
    {
      key: 'programme',
      header: 'Programme',
      accessor: (compte) => nomProgramme(compte.programme),
      sortable: true,
      render: (compte) => nomProgramme(compte.programme),
    },
    {
      key: 'solde_points',
      header: 'Solde',
      sortable: true,
      render: (compte) => (
        <span className="font-semibold tabular-nums text-primary">{formatPoints(compte.solde_points)}</span>
      ),
    },
    {
      key: 'points_cumules_total',
      header: 'Cumulés',
      className: 'hidden md:table-cell',
      render: (compte) => <span className="tabular-nums">{formatPoints(compte.points_cumules_total)}</span>,
    },
    {
      key: 'points_utilises_total',
      header: 'Utilisés',
      className: 'hidden md:table-cell',
      render: (compte) => <span className="tabular-nums">{formatPoints(compte.points_utilises_total)}</span>,
    },
    {
      key: 'updated_at',
      header: 'Mis à jour',
      sortable: true,
      render: (compte) => <span className="text-xs">{formatDateTime(compte.updated_at)}</span>,
    },
  ]

  return (
    <div className="space-y-4">
      <ReusableTable
        columns={columns}
        data={comptes}
        rowKey="id"
        searchable
        searchValue={search}
        onSearchChange={(value) => {
          setSearch(value)
          resetPage()
        }}
        searchPlaceholder="Rechercher un compte…"
        selectable={false}
        sort={sort ?? null}
        onSortChange={(value) => {
          setSort(value ?? undefined)
          resetPage()
        }}
        pagination={{ total, page, pageSize, onPageChange: setPage, onPageSizeChange: setPageSize }}
        loading={isLoading}
        error={isError ? true : undefined}
        errorTitle="Impossible de charger les comptes de fidélité"
        onRetry={() => void refetch()}
        emptyMessage="Aucun compte de fidélité pour le moment. Vos comptes apparaîtront ici."
        exportFilename="Comptes fidélité"
        exportRows={comptes}
        exportColumns={[
          { label: 'Compte', value: (compte) => identifiantCourt(compte.id) },
          { label: 'Programme', value: (compte) => nomProgramme(compte.programme) },
          { label: 'Solde', value: (compte) => formatPoints(compte.solde_points) },
          { label: 'Cumulés', value: (compte) => formatPoints(compte.points_cumules_total) },
          { label: 'Utilisés', value: (compte) => formatPoints(compte.points_utilises_total) },
          { label: 'Mis à jour', value: (compte) => formatDateTime(compte.updated_at) },
        ]}
      />
    </div>
  )
}
