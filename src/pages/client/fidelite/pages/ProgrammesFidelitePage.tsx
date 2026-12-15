// Programmes de fidélité : référentiel STAR OIL (règle d'attribution, ratio
// points, période de validité). Lecture seule pour le client Entreprise.
import { ReusableTable, type ReusableTableColumn } from '@/components/shared'
import { Badge } from '@/components/ui/badge'
import { useListParams } from '@/hooks'
import { formatDate } from '@/utils'
import { useProgrammeFideliteList } from '../hooks'

function formatPeriode(debut: string | null, fin: string | null): string {
  if (!debut && !fin) return 'Sans limite'
  return `${debut ? formatDate(debut) : '—'} → ${fin ? formatDate(fin) : '—'}`
}

export function ProgrammesFidelitePage() {
  const { page, pageSize, search, setSearch, sort, setSort, resetPage, setPage, setPageSize } =
    useListParams<Record<string, never>>({})

  const { data, isLoading, isError, refetch } = useProgrammeFideliteList({
    search: search.trim() || undefined,
    ordering: sort,
    page,
    page_size: pageSize,
  })

  const programmes = data?.results ?? []
  const total = data?.count ?? 0

  const columns: ReusableTableColumn<(typeof programmes)[number]>[] = [
    {
      key: 'nom',
      header: 'Programme',
      sortable: true,
      render: (programme) => <span className="font-medium">{programme.nom}</span>,
    },
    {
      key: 'regle_attribution',
      header: "Règle d'attribution",
      className: 'hidden max-w-xs truncate lg:table-cell',
      render: (programme) => programme.regle_attribution || programme.description || '—',
    },
    {
      key: 'ratio_points',
      header: 'Ratio',
      className: 'hidden tabular-nums md:table-cell',
      render: (programme) => programme.ratio_points ?? '—',
    },
    {
      key: 'date_debut',
      header: 'Période',
      sortable: true,
      render: (programme) => (
        <span className="text-xs">{formatPeriode(programme.date_debut, programme.date_fin)}</span>
      ),
    },
    {
      key: 'est_actif',
      header: 'Actif',
      render: (programme) =>
        programme.est_actif ? (
          <Badge className="rounded-sm border-transparent bg-primary/10 text-primary">Oui</Badge>
        ) : (
          <Badge variant="secondary" className="rounded-sm">Non</Badge>
        ),
    },
  ]

  return (
    <div className="space-y-4">
      <ReusableTable
        columns={columns}
        data={programmes}
        rowKey="id"
        searchable
        searchValue={search}
        onSearchChange={(value) => {
          setSearch(value)
          resetPage()
        }}
        searchPlaceholder="Rechercher un programme…"
        selectable={false}
        sort={sort ?? null}
        onSortChange={(value) => {
          setSort(value ?? undefined)
          resetPage()
        }}
        pagination={{ total, page, pageSize, onPageChange: setPage, onPageSizeChange: setPageSize }}
        loading={isLoading}
        error={isError ? true : undefined}
        errorTitle="Impossible de charger les programmes de fidélité"
        onRetry={() => void refetch()}
        emptyMessage="Aucun programme de fidélité pour le moment. Les programmes disponibles apparaîtront ici."
        exportFilename="Programmes fidélité"
        exportRows={programmes}
        exportColumns={[
          { label: 'Programme', value: (programme) => programme.nom },
          { label: "Règle d'attribution", value: (programme) => programme.regle_attribution || programme.description || '—' },
          { label: 'Ratio', value: (programme) => programme.ratio_points ?? '—' },
          { label: 'Période', value: (programme) => formatPeriode(programme.date_debut, programme.date_fin) },
          { label: 'Actif', value: (programme) => programme.est_actif ? 'Oui' : 'Non' },
        ]}
      />
    </div>
  )
}
