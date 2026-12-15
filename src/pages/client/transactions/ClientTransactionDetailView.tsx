// Détail d'une transaction du client connecté, commun entreprise + particulier.
//
// Source : GET /ventes/transactions/{id}/ (détail) et
// GET /clients/moi/transactions/{id}/justificatif/ (PDF). Les tentatives liées
// au support sont listées via GET /ventes/transaction-tentatives/?support=…
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Download, Fuel, Loader2, MapPin, ShieldAlert } from 'lucide-react'
import { EmptyState, PageHeader } from '@/components/common'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useToast } from '@/components/ui/toast'
import { useAuthStore } from '@/store'
import {
  downloadTransactionJustificatif,
  listDevises,
  listTypesCarburant,
  type MyTransactionTentative,
} from '@/services/transactions'
import { useClientTransactionDetail, useTransactionTentatives } from './hooks'

function formatDate(value?: string | null): string {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

function formatMoney(value?: string | null): string {
  if (value == null || value === '') return '—'
  const amount = Number(value)
  return Number.isFinite(amount) ? amount.toLocaleString('fr-FR') : value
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
      <span className="text-muted-foreground text-xs font-medium uppercase">{label}</span>
      <p className="mt-1 break-words">{value}</p>
    </div>
  )
}

interface ClientTransactionDetailViewProps {
  /** Liste de l'espace courant, utilisée par le bouton retour. */
  backTo: string
  id?: string
  embedded?: boolean
}

export function ClientTransactionDetailView({ backTo, id: providedId }: ClientTransactionDetailViewProps) {
  const { t } = useTranslation()
  const { id: routeId } = useParams<{ id: string }>()
  const id = providedId ?? routeId
  const { toast } = useToast()
  const clientId = useAuthStore((state) => state.user?.clientId ?? null)
  const [downloading, setDownloading] = useState(false)

  const { data: transaction, isLoading, isError, refetch } = useClientTransactionDetail(id ?? null)
  const tentatives = useTransactionTentatives(transaction?.support ?? null)
  const { data: carburants = [] } = useQuery({
    queryKey: ['client-transactions', 'carburants'],
    queryFn: listTypesCarburant,
    staleTime: 5 * 60 * 1000,
  })
  const { data: devises = [] } = useQuery({
    queryKey: ['client-transactions', 'devises'],
    queryFn: listDevises,
    staleTime: 5 * 60 * 1000,
  })

  const backButton = (
    <Button variant="outline" asChild>
      <Link to={backTo}>
        <ArrowLeft className="size-4" aria-hidden="true" />
        {t('common.back')}
      </Link>
    </Button>
  )

  if (isLoading) {
    return (
      <div className="space-y-3 p-3">
        <PageHeader title={t('common.loading')} />
        <Skeleton className="h-52 w-full rounded-xl" />
      </div>
    )
  }

  if (isError) {
    return (
      <div className="space-y-4 p-3">
        <PageHeader title={t('transactions.detailTitle')} actions={backButton} />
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

  // Le détail est servi par un endpoint back-office : on refuse toute
  // transaction qui n'appartient pas au client connecté.
  const belongsToOtherClient = Boolean(
    transaction?.client && clientId && transaction.client !== clientId,
  )

  if (!transaction || belongsToOtherClient) {
    return (
      <div className="space-y-4 p-3">
        <PageHeader title={t('transactions.detailTitle')} actions={backButton} />
        <EmptyState title={t('common.noData')} />
      </div>
    )
  }

  const currency =
    transaction.devise_display || devises.find((item) => item.id === transaction.devise)?.code || ''
  const fuelLabel =
    transaction.type_carburant_display ||
    carburants.find((item) => item.id === transaction.type_carburant)?.code ||
    String(transaction.type_carburant)

  const handleDownloadReceipt = async () => {
    if (downloading) return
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

  return (
    <div className="space-y-6 p-3">
      <PageHeader
        title={transaction.reference}
        subtitle={`${transaction.station_display} · ${transaction.pompe_display}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {backButton}
            <Button onClick={() => void handleDownloadReceipt()} disabled={downloading}>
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
                className={`rounded-full border-transparent ${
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
          <InfoItem label={t('transactions.fields.typeCarburant')} value={fuelLabel} />
          <InfoItem
            label={t('transactions.fields.volumeServi')}
            value={
              transaction.volume_servi == null || transaction.volume_servi === ''
                ? '—'
                : `${Number(transaction.volume_servi).toLocaleString('fr-FR')} L`
            }
          />
          <InfoItem
            label={t('transactions.fields.prixUnitaire')}
            value={
              transaction.prix_unitaire == null || transaction.prix_unitaire === ''
                ? '—'
                : `${formatMoney(transaction.prix_unitaire)} ${currency}`.trim()
            }
          />
          <InfoItem
            label={t('transactions.fields.montantTotal')}
            value={
              transaction.montant_total == null || transaction.montant_total === ''
                ? '—'
                : `${formatMoney(transaction.montant_total)} ${currency}`.trim()
            }
          />
          <InfoItem
            label={t('transactions.fields.modePaiement')}
            value={transaction.mode_paiement_display || '—'}
          />
          <InfoItem
            label={t('transactions.fields.support')}
            value={transaction.support_numero || '—'}
          />
          <InfoItem
            label={t('transactions.fields.client')}
            value={transaction.client_display || '—'}
          />
          <InfoItem
            label={t('transactions.fields.vehicule')}
            value={transaction.vehicule_display || '—'}
          />
          <InfoItem
            label={t('transactions.fields.conducteur')}
            value={transaction.conducteur_display || '—'}
          />
          <InfoItem label={t('transactions.fields.user')} value={transaction.user_username || '—'} />
          <InfoItem
            label={t('transactions.fields.dateTransaction')}
            value={formatDate(transaction.date_transaction)}
          />
          <InfoItem
            label={t('transactions.fields.immatriculationRelevee')}
            value={transaction.immatriculation_relevee ?? '—'}
          />
          <InfoItem
            label={t('transactions.fields.idempotencyKey')}
            value={transaction.idempotency_key}
          />
          <div className="flex items-center gap-2">
            {transaction.est_mode_degrade && (
              <Badge className="rounded-full bg-amber-500/10 text-amber-600">
                {t('transactions.fields.estModeDegrade')}
              </Badge>
            )}
            {transaction.anomalie_detectee && (
              <Badge className="rounded-full bg-destructive/10 text-destructive">
                <ShieldAlert className="size-3" aria-hidden="true" />
                {t('transactions.fields.anomalieDetectee')}
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="info">
        <TabsList className="mx-4 h-auto w-[calc(100%-2rem)] justify-start gap-2 rounded-none border-b border-border bg-transparent p-0 sm:gap-5">
          <TabsTrigger
            value="info"
            className="rounded-none border-b-[3px] border-transparent px-2 pt-2 pb-3 font-medium text-muted-foreground transition-colors hover:text-foreground data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:font-semibold data-[state=active]:text-primary"
          >
            <Fuel className="hidden size-4 sm:block" aria-hidden="true" />
            {t('transactions.tabInfo')}
          </TabsTrigger>
          <TabsTrigger
            value="tentatives"
            className="rounded-none border-b-[3px] border-transparent px-2 pt-2 pb-3 font-medium text-muted-foreground transition-colors hover:text-foreground data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:font-semibold data-[state=active]:text-primary"
          >
            {t('transactions.tabs.tentatives')}
            <span className="bg-muted text-muted-foreground hidden min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] leading-none font-semibold sm:inline-flex">
              {tentatives.data?.length ?? 0}
            </span>
          </TabsTrigger>
        </TabsList>
        <TabsContent value="info">
          <div className="space-y-3 px-4">
            {transaction.commentaire && (
              <p className="text-muted-foreground text-sm">{transaction.commentaire}</p>
            )}
            {transaction.type_anomalie && (
              <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-sm">
                <p className="font-medium text-destructive">{transaction.type_anomalie}</p>
                <p className="text-muted-foreground mt-1">
                  {transaction.commentaire_anomalie ?? ''}
                </p>
              </div>
            )}
          </div>
        </TabsContent>
        <TabsContent value="tentatives">
          <div className="px-4">
            {tentatives.isLoading ? (
              <Skeleton className="h-24 w-full rounded-xl" />
            ) : (tentatives.data?.length ?? 0) === 0 ? (
              <EmptyState title={t('transactions.noTentatives')} />
            ) : (
              <div className="overflow-hidden rounded-xl border border-border/50 bg-muted/30">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('transactions.fields.pompe')}</TableHead>
                      <TableHead>{t('transactions.fields.user')}</TableHead>
                      <TableHead className="hidden md:table-cell">
                        {t('transactions.fields.support')}
                      </TableHead>
                      <TableHead className="tabular-nums">
                        {t('transactions.fields.dateTentative')}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(tentatives.data ?? []).map((tentative: MyTransactionTentative) => (
                      <TableRow key={tentative.id}>
                        <TableCell className="font-medium text-foreground">
                          {tentative.pompe_display}
                        </TableCell>
                        <TableCell>{tentative.user_username || '—'}</TableCell>
                        <TableCell className="hidden font-mono text-xs md:table-cell">
                          {tentative.support_numero || '—'}
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {formatDate(tentative.date_tentative)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
