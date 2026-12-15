// Historique des transactions du client particulier.
//
// Logique : charge les transactions du client connecté
// (GET /clients/moi/transactions/) et les types de carburant, puis recherche
// plein-texte, tri sur la référence et pagination côté interface. Un clic sur
// une ligne (ou sur l'icône de détail) ouvre la transaction.
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Eye } from 'lucide-react'
import { ReusableTable, type ReusableTableColumn } from '@/components/shared'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DetailModal, PageHeader } from '@/components/common'
import { useClientPaths } from '@/hooks'
import { ClientTransactionDetailView } from '@/pages/client/transactions/ClientTransactionDetailView'
import { myTransactionsModuleConfig } from '../constants'
import { useMyTransactionList, useMyTypesCarburant } from '../hooks'
import { TicketHistoryPanel } from './TicketHistoryPanel'
import type { ClientTransaction } from '../types'
import { formatAmountWithCurrency } from '@/utils'

function formatMoney(value?: string | null): string {
  if (value == null || value === '') return '—'
  const amount = Number(value)
  return Number.isFinite(amount) ? formatAmountWithCurrency(amount, 'BIF') : '—'
}

export function HistoryListPage() {
  const { t } = useTranslation()
  const paths = useClientPaths()
  const historyPath = paths.transactions ?? paths.root
  const [detailId, setDetailId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState('transactions')
  const [sort, setSort] = useState<string | undefined>(undefined)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState<number>(myTransactionsModuleConfig.defaultPageSize)

  const { data: transactions = [], isLoading, isError, refetch } = useMyTransactionList()
  const { data: carburants = [] } = useMyTypesCarburant()

  const carburantLabel = (id: number) => carburants.find((x) => x.id === id)?.code ?? String(id)

  const openTransaction = (id: string) => {
    setDetailId(id)
  }

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    let result = transactions
    if (query) {
      result = result.filter((tr: ClientTransaction) =>
        [
          tr.reference,
          tr.station_display,
          tr.pompe_display,
          tr.client_display,
          tr.support_numero,
          tr.type_carburant_display,
        ].some((v) => (v ?? '').toLowerCase().includes(query)),
      )
    }
    if (sort) {
      const desc = sort.startsWith('-')
      const field = sort.replace(/^-/, '')
      result = [...result].sort((a, b) => {
        const av = String((a as unknown as Record<string, unknown>)[field] ?? '')
        const bv = String((b as unknown as Record<string, unknown>)[field] ?? '')
        return desc ? bv.localeCompare(av, 'fr') : av.localeCompare(bv, 'fr')
      })
    }
    return result
  }, [transactions, search, sort])

  const total = filtered.length
  const items = filtered.slice((page - 1) * pageSize, page * pageSize)

  const columns: ReusableTableColumn<ClientTransaction>[] = [
    {
      key: 'reference',
      header: t('transactions.fields.reference'),
      sortable: true,
      render: (tr) => (
        <span className="font-mono text-xs font-semibold tracking-[0.08em] text-foreground/80">
          {tr.reference}
        </span>
      ),
    },
    {
      key: 'station_display',
      header: t('transactions.fields.station'),
      render: (tr) => <span className="font-medium text-foreground">{tr.station_display}</span>,
    },
    {
      key: 'type_carburant_display',
      header: t('transactions.fields.typeCarburant'),
      className: 'hidden md:table-cell',
      render: (tr) => (
        <Badge variant="secondary" className="rounded-sm">
          {tr.type_carburant_display || carburantLabel(tr.type_carburant)}
        </Badge>
      ),
    },
    {
      key: 'volume_servi',
      header: t('transactions.fields.volumeServi'),
      className: 'hidden tabular-nums lg:table-cell',
      render: (tr) =>
        tr.volume_servi == null || tr.volume_servi === ''
          ? '—'
          : `${Number(tr.volume_servi).toLocaleString('fr-FR')} L`,
    },
    {
      key: 'montant_total',
      header: t('transactions.fields.montantTotal'),
      className: 'hidden tabular-nums xl:table-cell',
      render: (tr) => formatMoney(tr.montant_total),
    },
    {
      key: 'statut',
      header: t('transactions.fields.statut'),
      render: (tr) => (
        <Badge
          className={`rounded-sm border-transparent ${
            tr.statut === 'CONFIRMEE'
              ? 'bg-primary/10 text-primary'
              : tr.statut === 'ANNULEE'
                ? 'bg-destructive/10 text-destructive'
                : 'bg-muted text-muted-foreground'
          }`}
        >
          {tr.statut_display || tr.statut}
        </Badge>
      ),
    },
  ]

  return (
    <div className="space-y-4 p-3">
      <PageHeader title={t('transactions.title')} subtitle={t('transactions.description')} />
      <Tabs defaultValue="transactions" value={tab} onValueChange={setTab}>
        <TabsList aria-label={t('transactions.title')}>
          <TabsTrigger value="transactions">{t('transactions.title')}</TabsTrigger>
          <TabsTrigger value="tickets">{t('ticketHistory.tabTickets')}</TabsTrigger>
        </TabsList>
        <TabsContent value="transactions">
          <ReusableTable
            columns={columns}
            data={items}
            rowKey="id"
            searchable
            searchValue={search}
            onSearchChange={(value) => {
              setSearch(value)
              setPage(1)
            }}
            searchPlaceholder={t('common.search')}
            selectable={false}
            sort={sort ?? null}
            onSortChange={(value) => setSort(value ?? undefined)}
            pagination={{
              total,
              page,
              pageSize,
              onPageChange: setPage,
              onPageSizeChange: setPageSize,
            }}
            loading={isLoading}
            error={isError ? true : undefined}
            errorTitle={t('common.error')}
            onRetry={() => void refetch()}
            emptyMessage="Aucune transaction pour le moment. Vos opérations apparaîtront ici."
            exportFilename={t('transactions.title', 'Transactions')}
            exportRows={filtered}
            exportColumns={[
              { label: t('transactions.fields.reference'), value: (tr) => tr.reference },
              { label: t('transactions.fields.station'), value: (tr) => tr.station_display ?? '—' },
              { label: t('transactions.fields.typeCarburant'), value: (tr) => tr.type_carburant_display || carburantLabel(tr.type_carburant) },
              { label: t('transactions.fields.volumeServi'), value: (tr) => tr.volume_servi == null || tr.volume_servi === '' ? '—' : `${Number(tr.volume_servi).toLocaleString('fr-FR')} L` },
              { label: t('transactions.fields.montantTotal'), value: (tr) => formatMoney(tr.montant_total) },
              { label: t('transactions.fields.statut'), value: (tr) => tr.statut_display || tr.statut },
            ]}
            onRowClick={(tr) => openTransaction(tr.id)}
            rowActions={[
              {
                label: t('common.details'),
                icon: Eye,
                onClick: (tr) => openTransaction(tr.id),
              },
            ]}
          />
        </TabsContent>
        <TabsContent value="tickets">
          <Card className="gap-0 overflow-hidden py-0">
            <CardContent className="p-4">
              <TicketHistoryPanel />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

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
