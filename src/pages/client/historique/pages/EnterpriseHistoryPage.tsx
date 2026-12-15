// Transactions page (enterprise space): filterable, paginated table with
// detail drawer and exports.
//
// Données réelles : GET /clients/moi/transactions/ (liste complète via
// `no_pagination`, filtres + pagination appliqués côté interface) et
// GET …/{id}/justificatif/ pour le téléchargement du justificatif PDF.
// Source unique : src/services/transactions.
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Download, Eye, FileSpreadsheet, Loader2, Search, Banknote, CalendarDays, RotateCcw, X } from 'lucide-react'
import { ReusableTable, type ReusableTableColumn } from '@/components/shared'
import { DetailModal, EmptyState, PageHeader } from '@/components/common'
import { ClientTransactionDetailView } from '@/pages/client/transactions/ClientTransactionDetailView'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { KpiCard } from '@/components/ui/kpi-card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/components/ui/toast'
import { useSpaceRoutes } from '@/hooks'
import {
  downloadTransactionJustificatif,
  listMyTransactions,
  listTypesCarburant,
  type MyTransaction,
} from '@/services/transactions'
import { formatAmountInput, formatAmountWithCurrency, parseAmountInput, formatDateTime } from '@/utils'

function formatMoney(value?: string | null): string {
  if (value == null || value === '') return '—'
  const amount = Number(value)
  return Number.isFinite(amount) ? formatAmountWithCurrency(amount, 'BIF') : '—'
}

function formatVolume(value?: string | null): string {
  if (value == null || value === '') return '—'
  return `${Number(value).toLocaleString('fr-FR')} L`
}

function transactionDate(tx: MyTransaction): string {
  return tx.date_transaction ?? tx.created_at
}

function transactionAmount(tx: MyTransaction): number {
  const parsed = Number(tx.montant_total)
  return Number.isFinite(parsed) ? parsed : 0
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

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-muted-foreground text-xs">{label}</p>
      <p className="mt-0.5 font-medium">{value}</p>
    </div>
  )
}

function StatusBadge({ transaction }: { transaction: MyTransaction }) {
  return (
    <Badge
      className={`rounded-sm border-transparent ${
        transaction.statut === 'CONFIRMEE'
          ? 'bg-primary/10 text-primary'
          : transaction.statut === 'ANNULEE'
            ? 'bg-destructive/10 text-destructive'
            : 'bg-muted text-muted-foreground'
      }`}
    >
      {transaction.statut_display || transaction.statut}
    </Badge>
  )
}

export function EnterpriseTransactionsPage() {
  const { t } = useTranslation()
  const routes = useSpaceRoutes()
  const historyPath = routes.historique ?? routes.root
  const [detailId, setDetailId] = useState<string | null>(null)
  const { toast } = useToast()
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(7)
  const [filters, setFilters] = useState({
    station: '',
    support: '',
    minAmount: '',
    maxAmount: '',
    startDate: '',
    endDate: '',
  })

  const {
    data: transactions = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({ queryKey: ['client-moi', 'transactions'], queryFn: listMyTransactions })
  const { data: typesCarburant = [] } = useQuery({
    queryKey: ['client-moi', 'transactions', 'carburants'],
    queryFn: listTypesCarburant,
  })

  const stations = useMemo(
    () => Array.from(new Set(transactions.map((tx) => tx.station_display))).sort(),
    [transactions],
  )

  const fuelLabel = (tx: MyTransaction) =>
    tx.type_carburant_display ||
    typesCarburant.find((item) => item.id === tx.type_carburant)?.code ||
    String(tx.type_carburant)

  const filtered = useMemo(() => {
    const supportQuery = filters.support.trim().toLowerCase()
    const min = filters.minAmount === '' ? null : parseAmountInput(filters.minAmount)
    const max = filters.maxAmount === '' ? null : parseAmountInput(filters.maxAmount)
    return transactions.filter((tx) => {
      if (filters.station && tx.station_display !== filters.station) return false
      if (
        supportQuery &&
        ![tx.support_numero, tx.mode_paiement_display].some((v) =>
          (v ?? '').toLowerCase().includes(supportQuery),
        )
      ) {
        return false
      }
      const amount = transactionAmount(tx)
      if (min !== null && Number.isFinite(min) && amount < min) return false
      if (max !== null && Number.isFinite(max) && amount > max) return false
      const day = transactionDate(tx).slice(0, 10)
      if (filters.startDate && day < filters.startDate) return false
      if (filters.endDate && day > filters.endDate) return false
      return true
    })
  }, [transactions, filters])

  const total = filtered.length
  const [sort, setSort] = useState<string | undefined>(undefined)

  const sorted = useMemo(() => {
    if (sort === 'reference') {
      return [...filtered].sort((a, b) => a.reference.localeCompare(b.reference))
    }
    if (sort === '-reference') {
      return [...filtered].sort((a, b) => b.reference.localeCompare(a.reference))
    }
    return filtered
  }, [filtered, sort])

  const items = sorted.slice((page - 1) * pageSize, page * pageSize)

  const totalVolume = filtered.reduce((sum, tx) => sum + (Number(tx.volume_servi) || 0), 0)
  const totalAmount = filtered.reduce((sum, tx) => sum + transactionAmount(tx), 0)

  const updateFilter = (key: keyof typeof filters, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }))
    setPage(1)
  }

  const clearFilters = () => {
    setFilters({ station: '', support: '', minAmount: '', maxAmount: '', startDate: '', endDate: '' })
    setPage(1)
  }

  const activeChips = (
    [
      { key: 'station', label: t('transactions.station'), value: filters.station },
      { key: 'support', label: t('transactions.support'), value: filters.support },
      { key: 'minAmount', label: t('transactions.minAmount'), value: filters.minAmount },
      { key: 'maxAmount', label: t('transactions.maxAmount'), value: filters.maxAmount },
      { key: 'startDate', label: t('transactions.startDate'), value: filters.startDate },
      { key: 'endDate', label: t('transactions.endDate'), value: filters.endDate },
    ] as const
  ).filter((chip) => chip.value.trim() !== '')

  const hasActiveFilters = activeChips.length > 0

  const exportExcel = async () => {
    try {
      const ExcelJS = (await import('exceljs')).default
      const workbook = new ExcelJS.Workbook()
      const sheet = workbook.addWorksheet('Transactions')
      sheet.addRow([
        'Date',
        'Référence',
        'Station',
        'Pompe',
        'Support',
        'Carburant',
        'Volume (L)',
        'Montant',
        'Statut',
        'Mode dégradé',
      ])
      for (const tx of filtered) {
        sheet.addRow([
          formatDateTime(transactionDate(tx)),
          tx.reference,
          tx.station_display,
          tx.pompe_display,
          tx.support_numero || tx.mode_paiement_display,
          fuelLabel(tx),
          tx.volume_servi ?? '—',
          tx.montant_total ?? '—',
          tx.statut_display || tx.statut,
          tx.est_mode_degrade ? 'Oui' : 'Non',
        ])
      }
      const buffer = await workbook.xlsx.writeBuffer()
      downloadBlob(new Blob([buffer]), 'transactions.xlsx')
      toast.success(t('transactions.exportOk'))
    } catch {
      toast.error(t('transactions.exportError'))
    }
  }

  const transactionColumns: ReusableTableColumn<MyTransaction>[] = [
    {
      key: 'reference',
      header: t('transactions.id'),
      sortable: true,
      render: (tx) => (
        <span className="font-mono text-xs whitespace-nowrap">{tx.reference}</span>
      ),
    },
    {
      key: 'station_display',
      header: t('transactions.station'),
      render: (tx) => (
        <span>
          <span className="block font-medium">{tx.station_display}</span>
          <span className="text-muted-foreground block text-xs">{tx.pompe_display}</span>
        </span>
      ),
    },
    {
      key: 'fuel',
      header: t('transactions.fuel'),
      render: (tx) => (
        <Badge className="rounded-sm border-transparent bg-brand font-semibold text-white uppercase">
          {fuelLabel(tx)}
        </Badge>
      ),
    },
    {
      key: 'volume_servi',
      header: t('transactions.volume'),
      className: 'text-right tabular-nums',
      render: (tx) => formatVolume(tx.volume_servi),
    },
  ]

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t('transactions.title')}</h1>
        <p className="text-muted-foreground text-sm">{t('transactions.subtitle')}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <KpiCard
          label={t('transactions.kpi.count')}
          value={filtered.length}
          hint={t('transactions.kpi.countHint')}
          tone="brand"
        />
        <KpiCard
          label={t('transactions.kpi.volume')}
          value={`${totalVolume.toLocaleString('fr-FR')} L`}
          hint={t('transactions.kpi.volumeHint')}
          tone="secondary"
        />
        <KpiCard
          label={t('transactions.kpi.amount')}
          value={formatAmountWithCurrency(totalAmount, 'BIF')}
          hint={t('transactions.kpi.amountHint')}
          tone="brand"
        />
      </div>

      <Card>
        <CardContent className="space-y-3 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" aria-hidden="true" />
              <Input
                id="tx-support"
                value={filters.support}
                placeholder={t('common.search')}
                aria-label={t('common.search')}
                onChange={(event) => updateFilter('support', event.target.value)}
                className="min-h-11 rounded-lg pl-9"
              />
            </div>
            <Select
              id="tx-station"
              aria-label={t('transactions.station')}
              value={filters.station}
              onChange={(event) => updateFilter('station', event.target.value)}
              className="min-h-11 rounded-lg sm:w-48"
            >
              <option value="">{t('common.all')}</option>
              {stations.map((station) => (
                <option key={station} value={station}>
                  {station}
                </option>
              ))}
            </Select>
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground text-sm whitespace-nowrap" role="status" aria-live="polite">
                {filtered.length} {t('transactions.results')}
              </span>
              <Button variant="ghost" size="sm" onClick={clearFilters} disabled={!hasActiveFilters} className="shrink-0 font-semibold hover:text-brand disabled:opacity-40">
                <RotateCcw className="size-4" aria-hidden="true" />
                {t('transactions.clearFilters')}
              </Button>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="grid gap-2">
              <Label htmlFor="tx-min" className="inline-flex items-center gap-1.5 text-sm font-semibold">
                <Banknote className="size-4 text-brand" aria-hidden="true" />
                {t('transactions.minAmount')}
              </Label>
              <Input
                id="tx-min"
                type="text"
                inputMode="numeric"
                value={filters.minAmount}
                placeholder="0"
                onChange={(event) => updateFilter('minAmount', formatAmountInput(event.target.value, 'BIF'))}
                className="min-h-11 rounded-lg"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="tx-max" className="inline-flex items-center gap-1.5 text-sm font-semibold">
                <Banknote className="size-4 text-brand" aria-hidden="true" />
                {t('transactions.maxAmount')}
              </Label>
              <Input
                id="tx-max"
                type="text"
                inputMode="numeric"
                value={filters.maxAmount}
                onChange={(event) => updateFilter('maxAmount', formatAmountInput(event.target.value, 'BIF'))}
                className="min-h-11 rounded-lg"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="tx-start" className="inline-flex items-center gap-1.5 text-sm font-semibold">
                <CalendarDays className="size-4 text-brand" aria-hidden="true" />
                {t('transactions.startDate')}
              </Label>
              <Input
                id="tx-start"
                type="date"
                value={filters.startDate}
                onChange={(event) => updateFilter('startDate', event.target.value)}
                className="min-h-11 rounded-lg"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="tx-end" className="inline-flex items-center gap-1.5 text-sm font-semibold">
                <CalendarDays className="size-4 text-brand" aria-hidden="true" />
                {t('transactions.endDate')}
              </Label>
              <Input
                id="tx-end"
                type="date"
                value={filters.endDate}
                onChange={(event) => updateFilter('endDate', event.target.value)}
                className="min-h-11 rounded-lg"
              />
            </div>
          </div>
          {hasActiveFilters && (
            <div className="flex flex-wrap gap-2 border-t border-border pt-4" aria-label={t('transactions.filtersTitle')}>
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => updateFilter(chip.key, '')}
                  aria-label={`${chip.label} : ${chip.value}`}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-brand/30 bg-brand/5 px-3 text-xs font-semibold transition-colors hover:border-brand hover:text-brand"
                >
                  {chip.label} : {chip.value}
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <ReusableTable
        columns={transactionColumns}
        data={items}
        rowKey="id"
        searchable={false}
        selectable={false}
        sort={sort ?? null}
        onSortChange={(value) => {
          setSort(value ?? undefined)
          setPage(1)
        }}
        pagination={{ total, page, pageSize, onPageChange: setPage, onPageSizeChange: setPageSize }}
        loading={isLoading}
        error={isError ? true : undefined}
        errorTitle={t('common.loadError')}
        onRetry={() => void refetch()}
        emptyMessage="Aucune transaction pour le moment. Vos opérations apparaîtront ici."
        banner={<span className="text-muted-foreground text-sm">{t('transactions.listSubtitle')}</span>}
        toolbarActions={
          <Button variant="outline" size="sm" onClick={() => void exportExcel()}>
            <FileSpreadsheet className="size-4" aria-hidden="true" />
            {t('transactions.export')}
          </Button>
        }
        rowActions={[
          {
            label: t('common.view'),
            icon: Eye,
            onClick: (tx) => setDetailId(tx.id),
          },
        ]}
      />

      <DetailModal
        open={detailId !== null}
        onClose={() => setDetailId(null)}
        title={t('transactions.detailTitle')}
      >
        {detailId !== null ? (
          <ClientTransactionDetailView id={detailId} embedded backTo={historyPath} />
        ) : null}
      </DetailModal>
    </div>
  )
}

export function EnterpriseTransactionDetailPage() {
  const { t } = useTranslation()
  const routes = useSpaceRoutes()
  const historyPath = routes.historique ?? routes.root
  const { id } = useParams<{ id: string }>()
  const { toast } = useToast()
  const [downloading, setDownloading] = useState(false)
  const { data: transactions = [], isLoading } = useQuery({
    queryKey: ['client-moi', 'transactions'],
    queryFn: listMyTransactions,
  })
  const { data: typesCarburant = [] } = useQuery({
    queryKey: ['client-moi', 'transactions', 'carburants'],
    queryFn: listTypesCarburant,
  })
  const transaction = transactions.find((item) => item.id === id)
  const fuelLabel =
    transaction?.type_carburant_display ||
    typesCarburant.find((item) => item.id === transaction?.type_carburant)?.code ||
    (transaction ? String(transaction.type_carburant) : '—')

  const downloadReceipt = async () => {
    if (!transaction || downloading) return
    setDownloading(true)
    try {
      const blob = await downloadTransactionJustificatif(transaction.id)
      downloadBlob(blob, `justificatif-${transaction.reference}.pdf`)
      toast.success(t('transactions.justificatifOk'))
    } catch {
      toast.error(t('transactions.justificatifError'))
    } finally {
      setDownloading(false)
    }
  }

  if (isLoading) {
    return <div className="space-y-3 p-3"><PageHeader title={t('common.loading')} /><Skeleton className="h-52 w-full rounded-xl" /></div>
  }

  if (!transaction) {
    return (
      <div className="space-y-4 p-3">
        <PageHeader title={t('transactions.detailTitle')} />
        <EmptyState title={t('common.noData')} />
        <Button variant="outline" asChild>
          <Link to={historyPath}>
            <ArrowLeft className="size-4" aria-hidden="true" />{t('common.back')}
          </Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6 p-3">
      <PageHeader
        title={transaction.reference}
        subtitle={`${transaction.station_display} · ${transaction.pompe_display}`}
        actions={
          <Button variant="outline" asChild>
            <Link to={historyPath}>
              <ArrowLeft className="size-4" aria-hidden="true" />{t('common.back')}
            </Link>
          </Button>
        }
      />
      <Card>
        <CardHeader>
          <CardTitle>{t('transactions.detailTitle')}</CardTitle>
          <CardDescription>{formatMoney(transaction.montant_total)}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <InfoItem label={t('transactions.date')} value={formatDateTime(transactionDate(transaction))} />
          <InfoItem label={t('transactions.pump')} value={transaction.pompe_display} />
          <InfoItem label={t('transactions.station')} value={transaction.station_display} />
          <InfoItem label={t('transactions.fuel')} value={fuelLabel} />
          <InfoItem label={t('transactions.volume')} value={formatVolume(transaction.volume_servi)} />
          <InfoItem label={t('transactions.support')} value={transaction.support_numero || transaction.mode_paiement_display || '—'} />
          <InfoItem label={t('transactions.supportNumber')} value={transaction.support_numero || '—'} />
          <div>
            <p className="text-muted-foreground text-xs">{t('common.status')}</p>
            <div className="mt-1 flex items-center gap-2">
              <StatusBadge transaction={transaction} />
              {transaction.est_mode_degrade && <Badge variant="outline">{t('transactions.degraded')}</Badge>}
            </div>
          </div>
        </CardContent>
      </Card>
      <Button onClick={() => void downloadReceipt()} disabled={downloading}>
        {downloading ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Download className="size-4" aria-hidden="true" />}
        {t('transactions.receipt')}
      </Button>
    </div>
  )
}
