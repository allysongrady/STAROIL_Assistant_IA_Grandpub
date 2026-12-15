// Vue partagée entreprise + particulier : liste des transactions du client
// connecté servie par GET /clients/moi/transactions/ (le même endpoint que le
// select de réclamation du formulaire d'incidents).
//
// Recherche, tri et pagination sont appliqués côté serveur : la requête est
// relancée à chaque changement. L'affichage utilise le ReusableTable commun.
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Download,
  Eye,
  Loader2,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from 'lucide-react'
import { PageHeader } from '@/components/common'
import {
  AdvancedFilterModal,
  ReusableTable,
  countActiveAdvancedFilters,
  type AdvancedFilterSection,
  type AdvancedFilterValue,
  type AdvancedFilterValues,
  type ReusableTableColumn,
} from '@/components/shared'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/components/ui/toast'
import { cn } from '@/lib/utils'
import {
  downloadTransactionJustificatif,
  listAllMyTransactions,
  type ClientTransactionsFilters,
  type MyTransaction,
  type TransactionOrdering,
} from '@/services/transactions'
import { formatDateTime } from '@/utils'
import { useClientTransactions } from './hooks'

interface FilterState extends AdvancedFilterValues {
  search: string
  /** '' signifie l'ordre par défaut et ne compte pas comme filtre actif. */
  ordering: TransactionOrdering | ''
}

const EMPTY_FILTERS: FilterState = {
  search: '',
  ordering: '',
}

const DEFAULT_ORDERING: TransactionOrdering = '-date_transaction'

export interface ClientTransactionsViewProps {
  title: string
  subtitle?: string
  /** Ouvre la page de détail de la transaction dans l'espace courant. */
  onOpenTransaction: (id: string) => void
  /** Action principale en haut à droite (ex. Nouvelle commande, Recharger...) */
  primaryAction?: {
    label: string
    onClick: () => void
    icon?: ReactNode
  }
}

function formatMoney(value?: string | null): string {
  if (value == null || value === '') return '—'
  const amount = Number(value)
  return Number.isFinite(amount) ? amount.toLocaleString('fr-FR') : value
}

function formatVolume(value?: string | null): string {
  if (value == null || value === '') return '—'
  const volume = Number(value)
  return Number.isFinite(volume) ? `${volume.toLocaleString('fr-FR')} L` : value
}

function formatDate(value?: string | null): string {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : formatDateTime(date)
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

/** Retarde la valeur pour éviter une requête à chaque frappe. */
function useDebouncedValue<T>(value: T, delay = 350): T {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebounced(value), delay)
    return () => window.clearTimeout(timeout)
  }, [value, delay])

  return debounced
}

const STATUS_CLASSES: Record<string, string> = {
  CONFIRMEE: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20',
  ANNULEE: 'bg-destructive/10 text-destructive border-destructive/20',
  REGULARISEE: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20',
  PRE_AUTORISEE: 'bg-muted text-muted-foreground border-border/60',
}

export function ClientTransactionsView({
  title,
  subtitle,
  onOpenTransaction,
}: ClientTransactionsViewProps) {
  const { t } = useTranslation()
  const { toast } = useToast()

  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS)
  const [draftFilters, setDraftFilters] = useState<FilterState>(EMPTY_FILTERS)
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [exporting, setExporting] = useState(false)
  const [downloadingId, setDownloadingId] = useState<string | null>(null)

  const debouncedSearch = useDebouncedValue(filters.search)
  const sort: TransactionOrdering = filters.ordering || DEFAULT_ORDERING

  const apiFilters = useMemo<ClientTransactionsFilters>(
    () => ({ search: debouncedSearch.trim() || undefined }),
    [debouncedSearch],
  )

  const queryOptions = useMemo(
    () => ({ page, pageSize, ordering: sort }),
    [page, pageSize, sort],
  )

  const { data, isLoading, isError, error, refetch } = useClientTransactions(
    apiFilters,
    queryOptions,
  )

  const transactions = data?.results ?? []
  const total = data?.count ?? 0

  const fuelLabel = (transaction: MyTransaction) =>
    transaction.type_carburant_display || String(transaction.type_carburant)

  const updateFilter = <K extends keyof FilterState>(key: K, value: FilterState[K]) => {
    setFilters((previous) => ({ ...previous, [key]: value }))
    setPage(1)
  }

  const resetFilters = () => {
    setFilters(EMPTY_FILTERS)
    setPage(1)
  }

  // GET /clients/moi/transactions/ n'expose que `search` et `ordering` comme
  // critères : les autres champs de l'ancien endpoint ne sont pas transmis.
  const advancedSections = useMemo<AdvancedFilterSection[]>(
    () => [
      {
        key: 'recherche',
        title: t('transactions.filters.searchTitle', 'Recherche et tri'),
        description: t(
          'transactions.filters.searchHint',
          'Les critères pris en charge par l’endpoint sont la recherche et l’ordre d’affichage.',
        ),
        icon: Search,
        fields: [
          {
            key: 'search',
            type: 'text',
            label: t('transactions.filters.search', 'Recherche'),
            placeholder: t('transactions.searchPlaceholder', 'Référence, support, station…'),
            fullWidth: true,
          },
          {
            key: 'ordering',
            type: 'single-select',
            label: t('transactions.filters.ordering', 'Ordre d’affichage'),
            optionColumns: 2,
            fullWidth: true,
            options: [
              {
                value: '',
                label: t('transactions.filters.orderDefault', 'Plus récentes'),
              },
              {
                value: 'date_transaction',
                label: t('transactions.filters.orderOldest', 'Plus anciennes'),
              },
              {
                value: 'reference',
                label: t('transactions.filters.orderReferenceAsc', 'Référence (A → Z)'),
              },
              {
                value: '-reference',
                label: t('transactions.filters.orderReferenceDesc', 'Référence (Z → A)'),
              },
              {
                value: 'montant_total',
                label: t('transactions.filters.orderAmountAsc', 'Montant croissant'),
              },
              {
                value: '-montant_total',
                label: t('transactions.filters.orderAmountDesc', 'Montant décroissant'),
              },
            ],
          },
        ],
      },
    ],
    [t],
  )

  const advancedFiltersCount = useMemo(
    () => countActiveAdvancedFilters(filters, advancedSections),
    [advancedSections, filters],
  )
  const hasAnyFilters = advancedFiltersCount > 0

  const openAdvancedFilters = () => {
    setDraftFilters(filters)
    setAdvancedOpen(true)
  }

  const updateDraftFilter = (key: string, value: AdvancedFilterValue) => {
    setDraftFilters((previous) => ({ ...previous, [key]: value }) as FilterState)
  }

  const resetDraftFilters = () => setDraftFilters(EMPTY_FILTERS)

  const applyAdvancedFilters = () => {
    setFilters(draftFilters)
    setPage(1)
    setAdvancedOpen(false)
  }

  const columns: ReusableTableColumn<MyTransaction>[] = [
    {
      key: 'reference',
      header: t('transactions.fields.reference', 'Référence'),
      sortable: true,
      className: 'font-mono text-xs font-bold tracking-[0.05em] text-foreground',
      render: (transaction) => transaction.reference,
    },
    {
      key: 'date_transaction',
      header: t('transactions.date', 'Date'),
      sortable: true,
      className: 'whitespace-nowrap text-xs tabular-nums text-muted-foreground',
      render: (transaction) => formatDate(transaction.date_transaction ?? transaction.created_at),
    },
    {
      key: 'station_display',
      header: t('transactions.station', 'Station & Pompe'),
      className: 'text-xs',
      render: (transaction) => (
        <span className="block">
          <span className="text-foreground font-semibold">{transaction.station_display}</span>
          {transaction.pompe_display && (
            <span className="text-muted-foreground mt-0.5 block text-[11px]">
              {transaction.pompe_display}
            </span>
          )}
        </span>
      ),
    },
    {
      key: 'type_carburant',
      header: t('transactions.fuel', 'Carburant'),
      className: 'hidden md:table-cell',
      render: (transaction) => (
        <Badge variant="outline" className="rounded-full text-[10px] font-medium">
          {fuelLabel(transaction)}
        </Badge>
      ),
    },
    {
      key: 'support_numero',
      header: t('transactions.support', 'Support / Carte'),
      className: 'hidden font-mono text-xs text-muted-foreground lg:table-cell',
      render: (transaction) => transaction.support_numero || transaction.mode_paiement_display || '—',
    },
    {
      key: 'vehicule_display',
      header: t('transactions.fields.vehicule', 'Véhicule'),
      className: 'hidden text-xs font-medium text-muted-foreground xl:table-cell',
      render: (transaction) => transaction.vehicule_display || transaction.immatriculation_relevee || '—',
    },
    {
      key: 'volume_servi',
      header: t('transactions.volume', 'Volume'),
      className: 'hidden text-right text-xs font-medium tabular-nums lg:table-cell',
      render: (transaction) => formatVolume(transaction.volume_servi),
    },
    {
      key: 'montant_total',
      header: t('transactions.amount', 'Montant'),
      sortable: true,
      className: 'hidden text-right text-xs font-bold tabular-nums text-foreground md:table-cell',
      render: (transaction) => {
        const amount = formatMoney(transaction.montant_total)
        return amount === '—' ? amount : `${amount} XOF`
      },
    },
    {
      key: 'statut',
      header: t('transactions.status', 'Statut'),
      render: (transaction) => (
        <Badge
          className={cn(
            'rounded-full border px-2 py-0.5 text-[11px] font-semibold',
            STATUS_CLASSES[transaction.statut] ?? 'bg-muted text-muted-foreground border-border/60',
          )}
        >
          {transaction.statut_display || transaction.statut}
        </Badge>
      ),
    },
  ]

  const handleDownloadReceipt = async (transaction: MyTransaction) => {
    if (downloadingId) return
    setDownloadingId(transaction.id)
    try {
      const blob = await downloadTransactionJustificatif(transaction.id)
      downloadBlob(blob, `justificatif-${transaction.reference}.pdf`)
      toast.success(t('transactions.justificatifOk', 'Justificatif téléchargé.'))
    } catch {
      toast.error(t('transactions.justificatifError', 'Le téléchargement du justificatif a échoué.'))
    } finally {
      setDownloadingId(null)
    }
  }

  const handleExport = async () => {
    if (exporting) return
    setExporting(true)
    try {
      const all = await listAllMyTransactions({ search: apiFilters.search })
      const ExcelJS = (await import('exceljs')).default
      const workbook = new ExcelJS.Workbook()
      const sheet = workbook.addWorksheet(t('transactions.title', 'Transactions'))
      sheet.addRow([
        t('transactions.date', 'Date'),
        t('transactions.fields.reference', 'Référence'),
        t('transactions.fields.station', 'Station'),
        t('transactions.fields.pompe', 'Pompe'),
        t('transactions.fields.support', 'Support'),
        t('transactions.fuel', 'Carburant'),
        t('transactions.fields.vehicule', 'Véhicule'),
        t('transactions.volume', 'Volume'),
        t('transactions.amount', 'Montant'),
        t('transactions.status', 'Statut'),
      ])
      for (const transaction of all) {
        sheet.addRow([
          transaction.date_transaction ? formatDate(transaction.date_transaction) : '',
          transaction.reference,
          transaction.station_display,
          transaction.pompe_display,
          transaction.support_numero || transaction.mode_paiement_display || '',
          fuelLabel(transaction),
          transaction.vehicule_display || transaction.immatriculation_relevee || '',
          transaction.volume_servi ?? '',
          transaction.montant_total ?? '',
          transaction.statut_display || transaction.statut,
        ])
      }
      const buffer = await workbook.xlsx.writeBuffer()
      downloadBlob(new Blob([buffer]), 'transactions.xlsx')
      toast.success(t('transactions.exportOk', 'Export Excel généré.'))
    } catch {
      toast.error(t('transactions.exportError', "L'export a échoué, veuillez réessayer."))
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title={title}
        subtitle={subtitle}
        // actions={
        //   primaryAction ? (
        //     <Button type="button" onClick={primaryAction.onClick}>
        //       {primaryAction.icon ?? <Plus className="size-4" aria-hidden="true" />}
        //       {primaryAction.label}
        //     </Button>
        //   ) : undefined
        // }
      />

      <ReusableTable
        columns={columns}
        data={transactions}
        rowKey="id"
        loading={isLoading}
        error={isError ? (error ?? true) : undefined}
        errorTitle={t('common.loadError', 'Erreur de chargement')}
        errorMessage={error instanceof Error ? error.message : undefined}
        onRetry={() => void refetch()}
        emptyMessage={t('transactions.emptyHint', 'Aucune transaction ne correspond aux filtres sélectionnés.')}
        searchable
        searchValue={filters.search}
        onSearchChange={(value) => updateFilter('search', value)}
        searchPlaceholder={t('transactions.searchPlaceholder', 'Référence, support, station…')}
        toolbarActions={
          <>
            <button
              type="button"
              onClick={openAdvancedFilters}
              aria-haspopup="dialog"
              aria-expanded={advancedOpen}
              className={cn(
                'inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-sm font-medium transition-colors hover:bg-accent focus:outline-none focus-visible:outline-none',
                advancedFiltersCount > 0
                  ? 'border-primary/30 bg-primary/5 text-primary'
                  : 'border-gray-200 text-gray-700 dark:border-border dark:text-foreground',
              )}
            >
              <SlidersHorizontal className="size-4" aria-hidden="true" />
              {t('transactions.filtersTitle', 'Filtres')}
              {advancedFiltersCount > 0 && (
                <span className="rounded bg-primary px-1.5 text-xs font-semibold text-primary-foreground">
                  {advancedFiltersCount}
                </span>
              )}
            </button>
            {hasAnyFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-sm text-gray-500 hover:bg-gray-50 focus:outline-none focus-visible:outline-none dark:text-muted-foreground dark:hover:bg-accent"
              >
                <RotateCcw className="size-4" aria-hidden="true" />
                {t('transactions.clearFilters', 'Réinitialiser')}
              </button>
            )}
          </>
        }
        pagination={{
          page,
          pageSize,
          total,
          onPageChange: setPage,
          onPageSizeChange: setPageSize,
        }}
        pageSizeOptions={[10, 15, 25, 50]}
        sort={sort}
        onSortChange={(next) => {
          const value = next ?? ''
          updateFilter(
            'ordering',
            (value === DEFAULT_ORDERING ? '' : value) as TransactionOrdering | '',
          )
        }}
        rowActions={(transaction) => [
          {
            label: t('common.details', 'Détails'),
            icon: Eye,
            onClick: (row) => onOpenTransaction(row.id),
          },
          {
            label: t('transactions.receipt', 'Télécharger le justificatif'),
            icon: downloadingId === transaction.id ? Loader2 : Download,
            onClick: (row) => void handleDownloadReceipt(row),
          },
        ]}
        onRowClick={(transaction) => onOpenTransaction(transaction.id)}
        exportLabel={t('transactions.exportExcel', 'Exporter Excel')}
        onExport={() => void handleExport()}
        labels={{
          action: t('common.actions', 'Actions'),
          results: (count) => `${count} ${t('transactions.results', 'transactions')}`,
          rowsPerPage: t('common.perPage', 'par page'),
          sort: t('common.sort', 'Trier'),
        }}
      />

      <AdvancedFilterModal
        open={advancedOpen}
        onClose={() => setAdvancedOpen(false)}
        onApply={applyAdvancedFilters}
        onReset={resetDraftFilters}
        values={draftFilters}
        onChange={updateDraftFilter}
        sections={advancedSections}
        title={t('common.advancedFilters.title', 'Filtres avancés')}
        description={t(
          'transactions.filtersSubtitle',
          'Recherchez une transaction et choisissez son ordre d’affichage.',
        )}
        resetLabel={t('common.advancedFilters.reset', 'Réinitialiser')}
        applyLabel={t('common.advancedFilters.apply', 'Appliquer les filtres')}
        summaryTitle={t('common.advancedFilters.selected', 'Filtres sélectionnés')}
        criteriaLabel={t('common.advancedFilters.criteria', 'critère(s)')}
        allLabel={t('common.advancedFilters.all', 'Tous')}
        fromLabel={t('common.advancedFilters.from', 'Du')}
        toLabel={t('common.advancedFilters.to', 'Au')}
        minLabel={t('common.advancedFilters.min', 'Minimum')}
        maxLabel={t('common.advancedFilters.max', 'Maximum')}
      />
    </div>
  )
}
