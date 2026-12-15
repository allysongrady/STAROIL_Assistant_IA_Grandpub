import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { CalendarDays, Car } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { useSpaceRoutes } from '@/hooks'
import { formatDate } from '@/utils'
import type { Commande } from '../types'
import { commandeReferenceLabel, commandeVehiculeLabel, formatCommandeMontant } from '../utils'
import { CommandeActions } from './CommandeActions'
import { CommandeStatusBadge } from './CommandeStatusBadge'
import { CommandeTypeBadge } from './CommandeTypeBadge'

interface CommandeCardProps {
  commande: Commande
}

export function CommandeCard({ commande }: CommandeCardProps) {
  const { t } = useTranslation()
  const routes = useSpaceRoutes()
  const detailPath = `${routes.commandes ?? routes.root}/${commande.id}`
  const vehicule = commandeVehiculeLabel(commande)
  const reference = commandeReferenceLabel(commande.reference)

  return (
    <Card className="hover:border-primary/40 gap-0 overflow-hidden py-0 transition-all hover:shadow-md">
      <CardContent className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <Link
            to={detailPath}
            className="focus-visible:ring-ring/50 min-w-0 space-y-1.5 rounded-md focus-visible:ring-[3px] focus-visible:outline-none"
          >
            <span className="block truncate font-mono text-sm font-semibold">
              {reference ?? '—'}
            </span>
            <span className="flex flex-wrap items-center gap-2">
              <CommandeStatusBadge statut={commande.statut} label={commande.statut_display} />
              <CommandeTypeBadge type={commande.type} label={commande.type_display} />
            </span>
          </Link>
          <CommandeActions commande={commande} className="shrink-0" />
        </div>

        <div className="space-y-0.5">
          <p className="text-muted-foreground text-xs">{t('commandesClient.fields.amount')}</p>
          <p className="text-primary text-lg font-semibold tracking-tight">
            {formatCommandeMontant(commande.montant, commande.devise_display)}
          </p>
        </div>

        <dl className="text-muted-foreground grid grid-cols-2 gap-3 border-t pt-3 text-xs">
          <div className="flex min-w-0 items-center gap-1.5">
            <Car className="size-3.5 shrink-0" aria-hidden="true" />
            <dd className="truncate">{vehicule ?? '—'}</dd>
          </div>
          <div className="flex min-w-0 items-center gap-1.5">
            <CalendarDays className="size-3.5 shrink-0" aria-hidden="true" />
            <dd className="truncate">{formatDate(commande.created_at)}</dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  )
}
