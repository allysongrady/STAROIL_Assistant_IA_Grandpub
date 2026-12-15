import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { EmptyState, PageHeader } from '@/components/common'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useSpaceRoutes } from '@/hooks'
import {
  CommandeActions,
  CommandeStatusBadge,
  CommandeTypeBadge,
} from '../components'
import { useMaCommande, useStatutsCommande, useTypesCommande } from '../hooks'
import { commandeReferenceLabel, commandeVehiculeLabel, formatCommandeMontant } from '../utils'

function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <p className="text-muted-foreground text-xs">{label}</p>
      <p className="font-medium">{value}</p>
    </div>
  )
}

function displayValue(value: ReactNode): ReactNode {
  return value === null || value === undefined || value === '' ? '—' : value
}

function ticketDate(value?: string | null): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  }).format(date)
}

function ticketMoney(value: number | null | undefined, devise: string | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  return `${new Intl.NumberFormat('fr-FR').format(value)} ${devise?.trim() || 'XOF'}`
}

function maskedCard(value: string | null | undefined): string {
  if (!value) return '—'
  const digits = value.replace(/\D/g, '')
  if (digits.length < 4) return value
  return `•••• ${digits.slice(-4)}`
}

export interface CommandeDetailPageProps {
  /**
   * Base path of the list the "back" button and a successful deletion return
   * to. Defaults to the enterprise space; the individual space passes its own.
   */
  basePath?: string
  id?: string
  embedded?: boolean
  onClose?: () => void
}

export function CommandeDetailPage({
  basePath: providedBasePath,
  id: providedId,
}: CommandeDetailPageProps = {}) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const routes = useSpaceRoutes()
  const basePath = providedBasePath ?? routes.commandes ?? routes.root
  const { id: routeId } = useParams<{ id: string }>()
  const id = providedId ?? routeId
  const { data: commande, isLoading, isError, refetch } = useMaCommande(id)
  const typesQuery = useTypesCommande()
  const statutsQuery = useStatutsCommande()

  const backButton = (
    <Button variant="outline" asChild>
      <Link to={basePath}>
        <ArrowLeft className="size-4" aria-hidden="true" />
        {t('commandesClient.back')}
      </Link>
    </Button>
  )

  if (isLoading) {
    return (
      <div className="space-y-4">
        <PageHeader title={t('commandesClient.detailTitle')} />
        <Skeleton className="h-40 w-full rounded-xl" />
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    )
  }

  if (isError || !commande) {
    return (
      <div className="space-y-4">
        <PageHeader title={t('commandesClient.detailTitle')} actions={backButton} />
        <Card>
          <EmptyState
            title={isError ? t('commandesClient.errorTitle') : t('commandesClient.notFound')}
            action={
              isError ? (
                <Button variant="outline" onClick={() => void refetch()}>
                  {t('common.retry')}
                </Button>
              ) : undefined
            }
          />
        </Card>
      </div>
    )
  }

  const vehicule = commandeVehiculeLabel(commande)
  const hasActions = (commande.actions_possibles ?? []).length > 0
  const isTicket = commande.type === 'TICKETS'
  const typeDescription = typesQuery.data?.find(
    (item) => item.id === commande.type_commande || item.code.trim().toUpperCase() === commande.type,
  )?.description?.trim()
  const typeLabel = typeDescription || commande.type_display
  const statutCode = statutsQuery.data?.find(
    (item) => item.id === commande.statut_commande || item.code.trim().toUpperCase() === commande.statut,
  )?.code?.trim()
  const statutLabel = commande.statut_display || statutCode || commande.statut_code || commande.statut
  const ticket = commande.ticket_details
  const referenceLabel = commandeReferenceLabel(commande.reference)
  const devise = ticket?.devise || commande.devise_display
  const totalTicket = ticket?.total ?? commande.montant

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('commandesClient.detailTitle')}
        subtitle={referenceLabel ?? undefined}
        actions={
          <>
            {hasActions ? (
              <CommandeActions
                commande={commande}
                onDeleted={() => navigate(basePath)}
              />
            ) : null}
            {backButton}
          </>
        }
      />

      {!isTicket ? <Card>
        <CardHeader className="flex-row items-center justify-between gap-3">
          <CardTitle className="flex items-center gap-2">
            <CommandeTypeBadge type={commande.type} label={typeLabel} />
          </CardTitle>
          <CommandeStatusBadge statut={commande.statut} label={statutLabel} />
        </CardHeader>
        <CardContent className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <DetailRow
            label={t('commandesClient.fields.amount')}
            value={formatCommandeMontant(commande.montant, commande.devise_display)}
          />
          <DetailRow
            label={t('commandesClient.fields.quantity')}
            value={commande.quantite ?? '—'}
          />
          <DetailRow
            label={t('commandesClient.fields.mode')}
            value={commande.mode_reglement_display || '—'}
          />
          <DetailRow label={t('commandesClient.fields.vehicle')} value={vehicule ?? '—'} />
          <DetailRow
            label={t('commandesClient.fields.date')}
            value={ticketDate(commande.date_commande)}
          />
          <DetailRow
            label={t('commandesClient.fields.createdAt')}
            value={ticketDate(commande.created_at)}
          />
          {/* COMMANDE_DETAIL_VALIDEE_PAR */}
          <DetailRow
            label={t('commandes.fields.valideePar')}
            value={commande.validee_par_username || commande.validee_par || '—'}
          />
        </CardContent>
      </Card> : (
        <>
          <Card>
            <CardHeader className="flex-row items-center justify-between gap-3">
              <CardTitle className="flex items-center gap-2">
                <CommandeTypeBadge type={commande.type} label={typeLabel} />
              </CardTitle>
              <CommandeStatusBadge statut={commande.statut} label={statutLabel} />
            </CardHeader>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-base">{t('commandesClient.ticket.ticket')}</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
              <DetailRow label={t('commandesClient.ticket.number')} value={displayValue(ticket?.numero || referenceLabel)} />
              <DetailRow label={t('commandesClient.ticket.date')} value={ticketDate(ticket?.date || commande.date_commande)} />
              <DetailRow label={t('commandesClient.ticket.station')} value={displayValue(ticket?.station)} />
              <DetailRow label={t('commandesClient.ticket.stationAddress')} value={displayValue(ticket?.adresse_station)} />
              <DetailRow label={t('commandesClient.ticket.pump')} value={displayValue(ticket?.pompe)} />
              <DetailRow label={t('commandesClient.ticket.attendant')} value={displayValue(ticket?.pompiste)} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-base">{t('commandesClient.ticket.clientVehicle')}</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
              <DetailRow label={t('commandesClient.ticket.client')} value={displayValue(ticket?.client)} />
              <DetailRow label={t('commandesClient.ticket.card')} value={maskedCard(ticket?.carte)} />
              <DetailRow label={t('commandesClient.ticket.registration')} value={displayValue(ticket?.immatriculation || vehicule)} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-base">{t('commandesClient.ticket.fuel')}</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
              <DetailRow label={t('commandesClient.ticket.fuelType')} value={displayValue(ticket?.carburant)} />
              <DetailRow label={t('commandesClient.ticket.quantity')} value={ticket?.quantite == null ? displayValue(commande.quantite) : `${new Intl.NumberFormat('fr-FR').format(ticket.quantite)} L`} />
              <DetailRow label={t('commandesClient.ticket.unitPrice')} value={ticketMoney(ticket?.prix_unitaire, devise)} />
            </CardContent>
          </Card>
          <Card className="border-orange-300 bg-orange-50/70 dark:border-orange-900 dark:bg-orange-950/20">
            <CardContent className="flex flex-col gap-1 py-5">
              <p className="text-sm font-medium text-orange-800 dark:text-orange-300">{t('commandesClient.ticket.total')}</p>
              <p className="text-3xl font-bold tabular-nums text-orange-950 dark:text-orange-100">{ticketMoney(totalTicket, devise)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-base">{t('commandesClient.ticket.payment')}</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
              <DetailRow label={t('commandesClient.ticket.mode')} value={displayValue(ticket?.mode_paiement || commande.mode_reglement_display)} />
              <DetailRow label={t('commandesClient.ticket.balanceBefore')} value={ticketMoney(ticket?.solde_avant, devise)} />
              <DetailRow label={t('commandesClient.ticket.balanceAfter')} value={ticketMoney(ticket?.solde_apres, devise)} />
              <DetailRow label={t('commandesClient.ticket.points')} value={ticket?.points_gagnes == null ? '—' : `+${new Intl.NumberFormat('fr-FR').format(ticket.points_gagnes)} pts`} />
            </CardContent>
          </Card>
        </>
      )}

      {commande.commentaire ? (
        <Card>
          <CardHeader>
            <CardTitle>{t('commandesClient.fields.comment')}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm whitespace-pre-wrap">{commande.commentaire}</p>
          </CardContent>
        </Card>
      ) : null}

      {commande.motif_rejet ? (
        <Card className="border-destructive/30">
          <CardHeader>
            <CardTitle className="text-destructive">
              {t('commandesClient.fields.rejectionReason')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm whitespace-pre-wrap">{commande.motif_rejet}</p>
          </CardContent>
        </Card>
      ) : null}

    </div>
  )
}
