import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { Eye } from 'lucide-react'
import { ReusableTable, type ReusableTableColumn } from '@/components/shared'
import { Badge } from '@/components/ui/badge'
import { PageHeader } from '@/components/common'
import { PrimeSelectField } from '@/components/forms'
import { useClientsForConsommation, useConsommationList } from '../hooks'
import { formatAmountWithCurrency } from '@/utils'

const DEFAULT_PAGE_SIZE = 10

function formatMoney(value?: string | null): string {
  if (value == null || value === '') return '—'
  const amount = Number(value)
  return Number.isFinite(amount) ? formatAmountWithCurrency(amount, 'BIF') : '—'
}

function formatDate(value?: string | null): string {
  if (!value) return '—'
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' }).format(new Date(value))
}

export function ConsommationPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [clientFilter, setClientFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)

  const { data: clients = [] } = useClientsForConsommation()

  const { data, isLoading, isError, refetch } = useConsommationList({
    page,
    page_size: pageSize,
    search: search.trim().length > 0 ? search.trim() : undefined,
    client: clientFilter !== 'all' ? clientFilter : undefined,
  })

  const total = data?.count ?? 0
  const items = data?.results ?? []

  const columns: ReusableTableColumn<(typeof items)[number]>[] = [
    {
      key: 'immatriculation',
      header: t('consommation.fields.immatriculation'),
      render: (item) => (
        <span className="font-mono text-xs font-semibold tracking-[0.12em] text-foreground/80">
          {item.immatriculation}
        </span>
      ),
    },
    {
      key: 'vehicule',
      header: t('consommation.fields.vehicule'),
      className: 'hidden md:table-cell',
      render: (item) => [item.marque, item.modele].filter(Boolean).join(' ') || '—',
    },
    {
      key: 'nom_client',
      header: t('consommation.fields.nomClient'),
      className: 'hidden lg:table-cell',
      render: (item) => item.nom_client,
    },
    {
      key: 'nb_transactions',
      header: t('consommation.fields.nbTransactions'),
      className: 'hidden lg:table-cell',
      render: (item) => <Badge variant="secondary" className="rounded-sm">{item.nb_transactions}</Badge>,
    },
    {
      key: 'volume_total',
      header: t('consommation.fields.volumeTotal'),
      render: (item) =>
        item.volume_total == null ? '—' : `${Number(item.volume_total).toLocaleString('fr-FR')} L`,
    },
    {
      key: 'montant_total',
      header: t('consommation.fields.montantTotal'),
      className: 'hidden md:table-cell',
      render: (item) => <span className="font-medium">{formatMoney(item.montant_total)}</span>,
    },
    {
      key: 'derniere_transaction',
      header: t('consommation.fields.derniereTransaction'),
      className: 'hidden xl:table-cell',
      render: (item) => <span className="text-xs text-foreground/80">{formatDate(item.derniere_transaction)}</span>,
    },
  ]

  return (
    <div className="space-y-4 p-3">
      <PageHeader title={t('consommation.title')} subtitle={t('consommation.description')} />
      <ReusableTable
        columns={columns}
        data={items}
        rowKey="vehicule_id"
        searchable
        searchValue={search}
        onSearchChange={(value) => {
          setSearch(value)
          setPage(1)
        }}
        searchPlaceholder={t('common.search')}
        selectable={false}
        toolbarActions={
          <PrimeSelectField
            id="consommation-filter-client"
            label={t('consommation.fields.nomClient')}
            wrapperClassName="w-full max-w-[240px]"
            value={clientFilter}
            options={[
              { value: 'all', label: t('common.all') },
              ...clients.map((c) => ({ value: c.id, label: c.raison_sociale })),
            ]}
            onValueChange={(value) => {
              setClientFilter(value)
              setPage(1)
            }}
          />
        }
        pagination={{ total, page, pageSize, onPageChange: setPage, onPageSizeChange: setPageSize }}
        loading={isLoading}
        error={isError ? true : undefined}
        errorTitle={t('common.error')}
        errorMessage={t('common.loadError')}
        onRetry={() => void refetch()}
        emptyMessage="Aucune consommation pour le moment. Vos données de consommation apparaîtront ici."
        exportFilename={t('consommation.title', 'Consommations')}
        exportRows={items}
        exportColumns={[
          { label: t('consommation.fields.immatriculation'), value: (item) => item.immatriculation ?? '' },
          { label: t('consommation.fields.vehicule'), value: (item) => [item.marque, item.modele].filter(Boolean).join(' ') || '—' },
          { label: t('consommation.fields.nomClient'), value: (item) => item.nom_client ?? '' },
          { label: t('consommation.fields.nbTransactions'), value: (item) => item.nb_transactions ?? '' },
          { label: t('consommation.fields.volumeTotal'), value: (item) => item.volume_total == null ? '—' : `${Number(item.volume_total).toLocaleString('fr-FR')} L` },
          { label: t('consommation.fields.montantTotal'), value: (item) => formatMoney(item.montant_total) },
          { label: t('consommation.fields.derniereTransaction'), value: (item) => formatDate(item.derniere_transaction) },
        ]}
        rowActions={[
          {
            label: t('common.view'),
            icon: Eye,
            onClick: (item) => navigate(`/consommation/${item.vehicule_id}`),
          },
        ]}
      />
    </div>
  )
}
