// Détail d'une transaction du client particulier.
//
// Affiche les informations de la vente (statut, station, carburant, volume,
// montant, support, client, véhicule, date) et signale le mode dégradé ou une
// anomalie détectée. Le bouton justificatif télécharge le PDF via
// GET /clients/moi/transactions/{id}/justificatif/. L'onglet tentatives liste
// les tentatives liées au support utilisé.
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Download, Fuel, Loader2, MapPin, ShieldAlert } from 'lucide-react'
import { ReusableTable, type ReusableTableColumn } from '@/components/shared'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/components/ui/toast'
import { EmptyState, PageHeader } from '@/components/common'
import { useClientPaths } from '@/hooks'
import {
  useMyDevises,
  useMyTentativeList,
  useMyTransactionDetail,
  useMyTypesCarburant,
} from '../hooks'
import { downloadTransactionJustificatif } from '../services'
import type { ClientTransactionTentative } from '../types'
import { formatAmountWithCurrency } from '@/utils'

function formatDate(value?: string | null): string {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

export function CustomerTransactionDetailPage() {
  const { t } = useTranslation()
  const paths = useClientPaths()
  const listPath = paths.transactions ?? paths.root
  const { toast } = useToast()
  const { id } = useParams<{ id: string }>()
  const [tab, setTab] = useState('info')
  const [downloading, setDownloading] = useState(false)

  const { data: transaction, isLoading, isError, refetch } = useMyTransactionDetail(id ?? null)
  const { data: tentatives = [] } = useMyTentativeList(transaction?.support ?? null)
  const { data: carburants = [] } = useMyTypesCarburant()
  const { data: devises = [] } = useMyDevises()

  const handleDownloadJustificatif = async () => {
    if (!id || downloading) return
    setDownloading(true)
    try {
      const blob = await downloadTransactionJustificatif(id)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `justificatif-${transaction?.reference ?? id}.pdf`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
      toast.success(t('transactions.justificatifOk'))
    } catch {
      toast.error(t('transactions.justificatifError'))
    } finally {
      setDownloading(false)
    }
  }

  if (isLoading) {
    return (
      <div className="p-3">
        <PageHeader title={t('common.loading')} />
        <div className="space-y-3">
          {Array.from({ length: 5 }, (_, index) => (
            <Skeleton key={index} className="h-12 w-full rounded-xl" />
          ))}
        </div>
      </div>
    )
  }

  if (isError || !transaction) {
    return (
      <div className="space-y-4 p-3">
        <PageHeader
          title={t('transactions.detailTitle')}
          actions={
            <Button variant="outline" asChild>
              <Link to={listPath}>
                <ArrowLeft className="size-4" aria-hidden="true" />
                {t('common.back')}
              </Link>
            </Button>
          }
        />
        <EmptyState
          title={t('common.loadError')}
          action={
            <Button variant="outline" onClick={() => void refetch()}>
              {t('common.retry')}
            </Button>
          }
        />
      </div>
    )
  }

  const tentativeColumns: ReusableTableColumn<ClientTransactionTentative>[] = [
    {
      key: 'pompe_display',
      header: t('transactions.fields.pompe'),
      render: (tent) => (
        <span className="font-medium text-foreground">{tent.pompe_display}</span>
      ),
    },
    {
      key: 'user_username',
      header: t('transactions.fields.user'),
      render: (tent) => tent.user_username || '—',
    },
    {
      key: 'support_numero',
      header: t('transactions.fields.support'),
      className: 'hidden font-mono text-xs md:table-cell',
      render: (tent) => tent.support_numero || '—',
    },
    {
      key: 'date_tentative',
      header: t('transactions.fields.dateTentative'),
      className: 'tabular-nums',
      render: (tent) => formatDate(tent.date_tentative),
    },
  ]

  return (
    <div className="space-y-6 p-3">
      <PageHeader
        title={transaction.reference}
        subtitle={`${transaction.station_display} · ${transaction.pompe_display}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" asChild>
              <Link to={listPath}>
                <ArrowLeft className="size-4" aria-hidden="true" />
                {t('common.back')}
              </Link>
            </Button>
            <Button onClick={() => void handleDownloadJustificatif()} disabled={downloading}>
              {downloading ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="size-4" aria-hidden="true" />
              )}
              {t('transactions.receipt')}
            </Button>
          </div>
        }
      />

      <Card className="gap-0 overflow-hidden py-0">
        <CardHeader className="flex flex-row items-center gap-2 px-4 py-4">
          <MapPin className="size-4 text-muted-foreground" aria-hidden="true" />
          <CardTitle className="text-base">{t('transactions.detailsTitle')}</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 px-4 py-4 text-sm sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <div>
            <span className="text-muted-foreground text-xs font-medium uppercase">
              {t('transactions.fields.statut')}
            </span>
            <p className="mt-1">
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
            </p>
          </div>
          <div>
            <span className="text-muted-foreground text-xs font-medium uppercase">
              {t('transactions.fields.typeCarburant')}
            </span>
            <p>
              {transaction.type_carburant_display ||
                carburants.find((x) => x.id === transaction.type_carburant)?.code}
            </p>
          </div>
          <div>
            <span className="text-muted-foreground text-xs font-medium uppercase">
              {t('transactions.fields.volumeServi')}
            </span>
            <p className="tabular-nums">
              {transaction.volume_servi == null || transaction.volume_servi === ''
                ? '—'
                : `${Number(transaction.volume_servi).toLocaleString('fr-FR')} L`}
            </p>
          </div>
          <div>
            <span className="text-muted-foreground text-xs font-medium uppercase">
              {t('transactions.fields.prixUnitaire')}
            </span>
            <p className="tabular-nums">
              {transaction.prix_unitaire == null || transaction.prix_unitaire === ''
                ? '—'
                : formatAmountWithCurrency(Number(transaction.prix_unitaire), transaction.devise_display || devises.find((d) => d.id === transaction.devise)?.code || 'BIF')}
            </p>
          </div>
          <div>
            <span className="text-muted-foreground text-xs font-medium uppercase">
              {t('transactions.fields.montantTotal')}
            </span>
            <p className="tabular-nums">
              {transaction.montant_total == null || transaction.montant_total === ''
                ? '—'
                : formatAmountWithCurrency(Number(transaction.montant_total), transaction.devise_display || devises.find((d) => d.id === transaction.devise)?.code || 'BIF')}
            </p>
          </div>
          <div>
            <span className="text-muted-foreground text-xs font-medium uppercase">
              {t('transactions.fields.modePaiement')}
            </span>
            <p>{transaction.mode_paiement_display || '—'}</p>
          </div>
          <div>
            <span className="text-muted-foreground text-xs font-medium uppercase">
              {t('transactions.fields.support')}
            </span>
            <p className="font-mono text-xs">{transaction.support_numero || '—'}</p>
          </div>
          <div>
            <span className="text-muted-foreground text-xs font-medium uppercase">
              {t('transactions.fields.client')}
            </span>
            <p>{transaction.client_display || '—'}</p>
          </div>
          <div>
            <span className="text-muted-foreground text-xs font-medium uppercase">
              {t('transactions.fields.vehicule')}
            </span>
            <p>{transaction.vehicule_display || '—'}</p>
          </div>
          <div>
            <span className="text-muted-foreground text-xs font-medium uppercase">
              {t('transactions.fields.conducteur')}
            </span>
            <p>{transaction.conducteur_display || '—'}</p>
          </div>
          <div>
            <span className="text-muted-foreground text-xs font-medium uppercase">
              {t('transactions.fields.user')}
            </span>
            <p>{transaction.user_username || '—'}</p>
          </div>
          <div>
            <span className="text-muted-foreground text-xs font-medium uppercase">
              {t('transactions.fields.dateTransaction')}
            </span>
            <p className="tabular-nums">{formatDate(transaction.date_transaction)}</p>
          </div>
          <div>
            <span className="text-muted-foreground text-xs font-medium uppercase">
              {t('transactions.fields.immatriculationRelevee')}
            </span>
            <p>{transaction.immatriculation_relevee ?? '—'}</p>
          </div>
          <div>
            <span className="text-muted-foreground text-xs font-medium uppercase">
              {t('transactions.fields.idempotencyKey')}
            </span>
            <p className="font-mono text-xs">{transaction.idempotency_key}</p>
          </div>
          <div className="flex items-center gap-2">
            {transaction.est_mode_degrade && (
              <Badge className="rounded-sm bg-amber-500/10 text-amber-600">
                {t('transactions.fields.estModeDegrade')}
              </Badge>
            )}
            {transaction.anomalie_detectee && (
              <Badge className="rounded-sm bg-destructive/10 text-destructive">
                <ShieldAlert className="size-3" aria-hidden="true" />
                {t('transactions.fields.anomalieDetectee')}
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>

      <div>
        <Tabs value={tab} defaultValue="info" onValueChange={setTab}>
          <TabsList className="mx-4 h-auto w-[calc(100%-2rem)] justify-start gap-2 rounded-none border-b border-border bg-transparent p-0 sm:gap-5">
            <TabsTrigger
              value="info"
              className="rounded-none border-b-[3px] border-transparent px-2 pb-3 pt-2 font-medium text-muted-foreground transition-colors hover:text-foreground data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:font-semibold data-[state=active]:text-primary"
            >
              <Fuel className="hidden size-4 sm:block" aria-hidden="true" />
              {t('transactions.tabInfo')}
            </TabsTrigger>
            <TabsTrigger
              value="tentatives"
              className="rounded-none border-b-[3px] border-transparent px-2 pb-3 pt-2 font-medium text-muted-foreground transition-colors hover:text-foreground data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:font-semibold data-[state=active]:text-primary"
            >
              {t('transactions.tabs.tentatives')}
              <span className="bg-muted text-muted-foreground hidden min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-semibold leading-none sm:inline-flex">
                {tentatives.length}
              </span>
            </TabsTrigger>
          </TabsList>
          <TabsContent value="info">
            <div className="px-4">
              {(transaction.commentaire ?? null) && (
                <p className="text-sm text-muted-foreground">{transaction.commentaire}</p>
              )}
              {transaction.type_anomalie && (
                <div className="mt-3 rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-sm">
                  <p className="font-medium text-destructive">{transaction.type_anomalie}</p>
                  <p className="mt-1 text-muted-foreground">{transaction.commentaire_anomalie ?? ''}</p>
                </div>
              )}
            </div>
          </TabsContent>
          <TabsContent value="tentatives">
            <div className="px-4">
              <ReusableTable
                columns={tentativeColumns}
                data={tentatives}
                rowKey="id"
                searchable={false}
                selectable={false}
                initialPageSize={tentatives.length || 10}
                emptyMessage="Aucune tentative enregistrée pour le moment."
              />
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
