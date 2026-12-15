import { useMemo, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { EmptyState, PageHeader } from '@/components/common'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useSpaceRoutes } from '@/hooks'
import { useDevisesPaiement, useModesPaiement, usePaiement, useStatutsPaiement } from '../hooks'
import type { ReferentielItem } from '../types'
import {
  formatPaiementDate,
  formatPaiementMontant,
  paiementDeviseLabel,
  paiementModeLabel,
  paiementStatutLabel,
  shortRef,
} from '../utils'

function Row({ label, value }: { label: string; value: ReactNode }) {
  const display = value === null || value === undefined || value === '' ? '—' : value
  return (
    <div>
      <p className="text-muted-foreground text-xs">{label}</p>
      <p className="font-medium break-all">{display}</p>
    </div>
  )
}

export interface PaiementDetailPageProps {
  basePath?: string
  /** Identifiant fourni par une modale ; la route reste la source par défaut. */
  id?: string
  /** Masque l'en-tête de page et le retour (rendu embarqué dans une modale). */
  embedded?: boolean
}

export function PaiementDetailPage({
  basePath: providedBasePath,
  id: idProp,
  embedded = false,
}: PaiementDetailPageProps = {}) {
  const { t } = useTranslation()
  const routes = useSpaceRoutes()
  const basePath = providedBasePath ?? routes.paiement ?? routes.root
  const { id: routeId } = useParams<{ id: string }>()
  const id = idProp ?? routeId
  const { data: paiement, isLoading, isError, refetch } = usePaiement(id)
  const statutsQuery = useStatutsPaiement()
  const modesQuery = useModesPaiement()
  const devisesQuery = useDevisesPaiement()

  const statutById = useMemo(() => {
    const map = new Map<string, ReferentielItem>()
    for (const item of statutsQuery.data ?? []) map.set(String(item.id), item)
    return map
  }, [statutsQuery.data])

  const modeById = useMemo(() => {
    const map = new Map<string, ReferentielItem>()
    for (const item of modesQuery.data ?? []) map.set(String(item.id), item)
    return map
  }, [modesQuery.data])

  const backButton = (
    <Button variant="outline" asChild>
      <Link to={basePath}>
        <ArrowLeft className="size-4" aria-hidden="true" />
        {t('paiements.back', 'Retour aux paiements')}
      </Link>
    </Button>
  )

  if (isLoading) {
    return (
      <div className="space-y-4">
        {embedded ? null : <PageHeader title={t('paiements.detailTitle', 'Détail du paiement')} />}
        <Skeleton className="h-40 w-full rounded-xl" />
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    )
  }

  if (isError || !paiement) {
    return (
      <div className="space-y-4">
        {embedded ? null : (
          <PageHeader title={t('paiements.detailTitle', 'Détail du paiement')} actions={backButton} />
        )}
        <Card>
          <EmptyState
            title={isError ? t('common.loadError') : t('paiements.notFound', 'Paiement introuvable')}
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

  const devise = paiementDeviseLabel(paiement) || devisesQuery.data?.find(
    (item) => String(item.id) === String(paiement.devise),
  )?.code || ''
  const preuve = paiement.preuve_paiement
  const isProofImage = typeof preuve === 'string' && /^data:image\/|^https?:\/\/|^\/|\.|blob:/i.test(preuve)
  const statutLabel = paiementStatutLabel(paiement, statutById)
  const modeLabel = paiementModeLabel(paiement, modeById)

  return (
    <div className="space-y-4">
      {embedded ? null : (
        <PageHeader
          title={t('paiements.detailTitle', 'Détail du paiement')}
          subtitle={paiement.reference ?? shortRef(paiement.id)}
          actions={backButton}
        />
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-base font-medium">{t('paiements.sections.summary', 'Résumé')}</CardTitle>
          <Badge variant="secondary">{statutLabel}</Badge>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Row label={t('paiements.fields.reference', 'Référence')} value={paiement.reference} />
          <Row label={t('paiements.fields.montant', 'Montant')} value={formatPaiementMontant(paiement.montant, devise)} />
          <Row label={t('paiements.fields.mode', 'Mode de paiement')} value={modeLabel} />
          <Row label={t('paiements.fields.statut', 'Statut')} value={statutLabel} />
          <Row label={t('paiements.fields.devise', 'Devise')} value={devise || paiement.devise} />
          <Row label={t('paiements.fields.commande', 'Commande')} value={paiement.commande} />
          <Row label={t('paiements.fields.transaction', 'Transaction')} value={paiement.transaction} />
          <Row label={t('paiements.fields.fournisseur', 'Fournisseur')} value={paiement.fournisseur_paiement} />
          <Row label={t('paiements.fields.referenceExterne', 'Référence externe')} value={paiement.reference_externe} />
          <Row label={t('paiements.fields.dateInitiation', 'Date initiation')} value={formatPaiementDate(paiement.date_initiation)} />
          <Row label={t('paiements.fields.dateConfirmation', 'Date confirmation')} value={formatPaiementDate(paiement.date_confirmation)} />
          <Row label={t('paiements.fields.dateEcheance', "Date d'échéance")} value={paiement.date_echeance} />
          <Row label={t('paiements.fields.montantRecu', 'Montant reçu')} value={formatPaiementMontant(paiement.montant_recu, devise)} />
          <Row label={t('paiements.fields.monnaieRendue', 'Monnaie rendue')} value={formatPaiementMontant(paiement.monnaie_rendue, devise)} />
          <Row label={t('paiements.fields.telephonePayeur', 'Téléphone payeur')} value={paiement.telephone_payeur} />
          <Row label={t('paiements.fields.carte4', 'Carte (4 chiffres)')} value={paiement.carte_quatre_derniers_chiffres} />
          <Row label={t('paiements.fields.idempotencyKey', "Clé d'idempotence")} value={paiement.idempotency_key} />
          <Row label={t('paiements.fields.motifEchec', "Motif d'échec")} value={paiement.motif_echec} />
          <Row label={t('paiements.fields.createdAt', 'Créé le')} value={formatPaiementDate(paiement.created_at)} />
          <Row label={t('paiements.fields.updatedAt', 'Mis à jour le')} value={formatPaiementDate(paiement.updated_at)} />
        </CardContent>
      </Card>

      {preuve ? (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-medium">{t('paiements.fields.preuve', 'Preuve de paiement')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {isProofImage ? (
              <a href={preuve} target="_blank" rel="noreferrer" className="inline-block">
                <img
                  src={preuve}
                  alt={t('paiements.fields.preuve', 'Preuve de paiement')}
                  className="max-h-80 rounded-md border object-contain"
                />
              </a>
            ) : (
              <p className="text-sm break-all">{preuve}</p>
            )}
          </CardContent>
        </Card>
      ) : null}
    </div>
  )
}
