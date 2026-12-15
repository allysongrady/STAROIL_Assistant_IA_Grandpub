// Détail d'un profil de consommation (lecture seule).
import { useNavigate, useParams } from 'react-router-dom'
import { useSpaceRoutes } from '@/hooks'
import { ArrowLeft } from 'lucide-react'
import { EmptyState, PageHeader } from '@/components/common'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useProfilConsommationDetail } from '../hooks'

interface InfoRowProps {
  label: string
  value: string
}

function InfoRow({ label, value }: InfoRowProps) {
  return (
    <div className="space-y-1">
      <p className="text-muted-foreground text-xs">{label}</p>
      <p className="text-sm font-medium">{value}</p>
    </div>
  )
}

interface ProfilConsommationDetailPageProps {
  /** Identifiant fourni par une modale ; la route reste la source par défaut. */
  id?: string
  /** Masque l'en-tête de page et le retour (rendu embarqué dans une modale). */
  embedded?: boolean
}

export function ProfilConsommationDetailPage({
  id: idProp,
  embedded = false,
}: ProfilConsommationDetailPageProps = {}) {
  const { id: routeId } = useParams<{ id: string }>()
  const id = idProp ?? routeId ?? null
  const navigate = useNavigate()
  const routes = useSpaceRoutes()
  const flotteProfilesTab = `${routes.flotte!}?tab=profils`
  const { data: profil, isLoading, isError } = useProfilConsommationDetail(id)

  if (isLoading) {
    return (
      <div className="space-y-4 p-3">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    )
  }

  if (isError || !profil) {
    return (
      <div className="space-y-4 p-3">
        {embedded ? null : <PageHeader title="Profil introuvable" />}
        <EmptyState
          title="Ce profil n'existe pas ou n'est plus disponible"
          action={
            embedded ? undefined : (
              <Button
                onClick={() => navigate(flotteProfilesTab)}
                className="cursor-pointer"
              >
                Retour à la liste
              </Button>
            )
          }
        />
      </div>
    )
  }

  return (
    <div className="space-y-4 p-3">
      {embedded ? null : (
        <PageHeader
          title={profil.nom}
          subtitle="Profil de consommation"
          actions={
            <Button
              variant="outline"
              onClick={() => navigate(flotteProfilesTab)}
              className="cursor-pointer"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Liste
            </Button>
          }
        />
      )}

      <Card>
        <CardHeader className="px-4 py-4">
          <CardTitle className="text-base">Règles appliquées</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 px-4 pb-4 sm:grid-cols-2 lg:grid-cols-3">
          <InfoRow label="Volume plafond" value={profil.plafond_volume ?? '—'} />
          <InfoRow label="Type de plafond" value={profil.type_plafond_display || '—'} />
          <InfoRow
            label="Créneaux autorisés"
            value={`${(profil.heure_debut_autorisee ?? '00:00').slice(0, 5)} — ${(profil.heure_fin_autorisee ?? '23:59').slice(0, 5)}`}
          />
          <InfoRow
            label="Association au véhicule"
            value={profil.association_stricte ? 'Stricte' : 'Libre'}
          />
          <InfoRow label="OTP au plein" value={profil.necessite_otp ? 'Requis' : 'Non requis'} />
          <div className="space-y-1">
            <p className="text-muted-foreground text-xs">Statut</p>
            {profil.est_actif ? (
              <Badge className="bg-primary/10 text-primary rounded-sm border-transparent">
                Actif
              </Badge>
            ) : (
              <Badge variant="secondary" className="rounded-sm">
                Inactif
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
