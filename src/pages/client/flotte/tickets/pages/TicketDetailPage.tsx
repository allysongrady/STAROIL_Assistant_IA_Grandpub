// Ticket détail (Particulier) : affiche le détail d'un ticket et permet d'y naviguer.
import { useParams } from 'react-router-dom'
import { useTicketDetail } from '../hooks'
import { PageHeader } from '@/components/common'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ArrowLeft, Receipt } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatAmountWithCurrency } from '@/utils'

interface TicketDetailPageProps {
  /** Identifiant fourni par une modale ; la route reste la source par défaut. */
  id?: string
  /** Masque l'en-tête de page et le retour (rendu embarqué dans une modale). */
  embedded?: boolean
}

export function TicketDetailPage({ id: idProp, embedded = false }: TicketDetailPageProps = {}) {
  const { id: routeId } = useParams<{ id: string }>()
  const id = idProp ?? routeId
  const { data: ticket, isLoading, isError, error, refetch } = useTicketDetail(id ?? null)

  if (!id) {
    return null
  }

  if (isLoading) {
    return (
      <div className="space-y-4 p-3">
        {embedded ? null : <PageHeader title="Ticket" subtitle="Chargement…" />}
        <div className="h-64 animate-pulse rounded-md bg-muted" />
      </div>
    )
  }

  if (isError) {
    return (
      <div className="space-y-4 p-3">
        {embedded ? null : <PageHeader title="Ticket" subtitle="Erreur de chargement" />}
        <div className="border rounded-lg p-4 text-muted-foreground">
          {error.message}
          <Button variant="outline" onClick={() => void refetch()} className="mt-2 cursor-pointer">
            Réessayer
          </Button>
        </div>
      </div>
    )
  }

  if (!ticket) {
    return (
      <div className="space-y-4 p-3">
        {embedded ? null : <PageHeader title="Ticket" subtitle="Ticket introuvable" />}
      </div>
    )
  }

  return (
    <div className="space-y-4 p-3">
      {embedded ? null : (
        <PageHeader
          title="Ticket"
          subtitle={`Détail du ticket ${ticket.reference}`}
          actions={
            <Button
              onClick={() => window.history.back()}
              variant="outline"
              className="cursor-pointer"
            >
              <ArrowLeft className="size-4 mr-2" aria-hidden="true" />
              Retour
            </Button>
          }
        />
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Receipt className="size-4" aria-hidden="true" />
            Ticket {ticket.reference}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground text-sm">Statut</span>
              <Badge variant={ticket.statut === 'actif' ? 'default' : 'secondary'}>
                {ticket.statut_display || ticket.statut}
              </Badge>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground text-sm">Véhicule</span>
              {ticket.vehicule_display ? (
                <span className="font-medium">{ticket.vehicule_display}</span>
              ) : (
                <span className="text-muted-foreground">Non affecté</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground text-sm">Solde</span>
              <span className="font-mono text-sm tabular-nums">
                {formatAmountWithCurrency(ticket.solde ?? 0, 'FCFA')}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground text-sm">Créé le</span>
              <span className="font-medium">{new Date(ticket.created_at).toLocaleDateString('fr-FR')}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground text-sm">Mis à jour le</span>
              <span className="font-medium">{new Date(ticket.updated_at).toLocaleDateString('fr-FR')}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
