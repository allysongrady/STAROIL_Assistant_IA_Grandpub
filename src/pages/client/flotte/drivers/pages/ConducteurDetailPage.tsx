// Détail d'un conducteur.
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useSpaceRoutes } from '@/hooks'
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react'
import { ActionMenu, ConfirmDialog, EmptyState, PageHeader } from '@/components/common'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/components/ui/toast'
import { ConducteurFormDialog } from '../components'
import {
  useConducteurDetail,
  useDeleteConducteur,
  useUpdateConducteur,
} from '../hooks'
import type { Conducteur, ConducteurFormValues } from '../types'
import { useVehiculeList } from '@/pages/client/flotte/vehicles/hooks'
import { useAffectationList } from '@/pages/client/flotte/assignments/hooks'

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

function formatDate(value: string | null, emptyLabel = 'Non précisée'): string {
  if (!value) return emptyLabel
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' }).format(new Date(`${value.slice(0, 10)}T00:00:00`))
}

function getAssignmentStatus(start: string | null, end: string | null): 'À venir' | 'En cours' | 'Terminée' {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const startDate = start ? new Date(`${start.slice(0, 10)}T00:00:00`) : null
  const endDate = end ? new Date(`${end.slice(0, 10)}T00:00:00`) : null

  if (endDate && endDate < today) return 'Terminée'
  if (startDate && startDate > today) return 'À venir'
  return 'En cours'
}

function getDuration(start: string | null, end: string | null): string {
  if (!start) return 'Durée non précisée'
  const startDate = new Date(`${start.slice(0, 10)}T00:00:00`)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  if (startDate > today) {
    const daysUntilStart = Math.ceil((startDate.getTime() - today.getTime()) / 86_400_000)
    return `Commence dans ${daysUntilStart} jour${daysUntilStart > 1 ? 's' : ''}`
  }
  const endDate = end ? new Date(`${end.slice(0, 10)}T00:00:00`) : new Date()
  const days = Math.max(1, Math.ceil((endDate.getTime() - startDate.getTime()) / 86_400_000) + 1)
  return end ? `${days} jour${days > 1 ? 's' : ''}` : `En cours depuis ${days} jour${days > 1 ? 's' : ''}`
}

function toFormValues(conducteur: Conducteur): ConducteurFormValues {
  return {
    nom: conducteur.nom,
    prenom: conducteur.prenom,
    telephone: conducteur.telephone,
    email: conducteur.email,
    numero_permis: conducteur.numero_permis,
    vehicule: conducteur.vehicule ?? null,
    est_actif: conducteur.est_actif,
  }
}

interface ConducteurDetailPageProps {
  /** Identifiant fourni par une modale ; la route reste la source par défaut. */
  id?: string
  /** Masque l'en-tête de page et le retour (rendu embarqué dans une modale). */
  embedded?: boolean
  /** Ferme la modale parente après une suppression réussie (mode embarqué). */
  onClose?: () => void
}

export function ConducteurDetailPage({
  id: idProp,
  embedded = false,
  onClose,
}: ConducteurDetailPageProps = {}) {
  const { id: routeId } = useParams<{ id: string }>()
  const id = idProp ?? routeId ?? null
  const navigate = useNavigate()
  const routes = useSpaceRoutes()
  const { toast } = useToast()
  const flotteDriversTab = `${routes.flotte!}?tab=conducteurs`

  const { data: conducteur, isLoading, isError } = useConducteurDetail(id)
  const updateMutation = useUpdateConducteur()
  const { data: vehiculesData } = useVehiculeList({ page_size: 200 })
  const {
    data: affectationsData,
    isLoading: affectationsLoading,
    isError: affectationsError,
  } = useAffectationList({ conducteur: id ?? undefined, page_size: 100, ordering: '-date_debut' }, Boolean(id))
  const deleteMutation = useDeleteConducteur()

  const [formOpen, setFormOpen] = useState(false)
  const [submitLoading, setSubmitLoading] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)

  const handleEdit = async (values: ConducteurFormValues) => {
    if (!id) return
    setSubmitLoading(true)
    try {
      await updateMutation.mutateAsync({ id, values })
      toast.success('Conducteur mis à jour', `${values.prenom ?? ''} ${values.nom}`.trim())
      setFormOpen(false)
    } catch {
      toast.error('Mise à jour impossible')
    } finally {
      setSubmitLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!id) return
    try {
      await deleteMutation.mutateAsync(id)
      toast.success('Conducteur supprimé')
      if (embedded && onClose) onClose()
      else navigate(flotteDriversTab)
    } catch {
      toast.error('Suppression impossible')
      setConfirmOpen(false)
    }
  }

  const vehicule = vehiculesData?.results.find((item) => item.id === conducteur?.vehicule)

  if (isLoading) {
    return (
      <div className="space-y-4 p-3">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    )
  }

  if (isError || !conducteur) {
    return (
      <div className="space-y-4 p-3">
        {embedded ? null : <PageHeader title="Conducteur introuvable" />}
        <EmptyState
          title="Ce conducteur n'existe pas ou n'est plus rattaché à votre compte"
          action={
            embedded ? undefined : (
              <Button
                onClick={() => navigate(flotteDriversTab)}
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

  const actionsMenu = (
    <ActionMenu
      label="Actions"
      items={[
        {
          label: 'Modifier',
          icon: <Pencil className="size-4" aria-hidden="true" />,
          onSelect: () => setFormOpen(true),
        },
        {
          label: 'Supprimer',
          icon: <Trash2 className="size-4" aria-hidden="true" />,
          onSelect: () => setConfirmOpen(true),
          destructive: true,
        },
      ]}
    />
  )

  return (
    <div className="space-y-4 p-3">
      {embedded ? (
        <div className="flex justify-end">{actionsMenu}</div>
      ) : (
        <PageHeader
          title={`${conducteur.prenom ?? ''} ${conducteur.nom}`.trim()}
          subtitle="Conducteur"
          actions={
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                onClick={() => navigate(flotteDriversTab)}
                className="cursor-pointer"
              >
                <ArrowLeft className="size-4" aria-hidden="true" />
                Liste
              </Button>
              {actionsMenu}
            </div>
          }
        />
      )}

      <Card>
        <CardHeader className="px-4 py-4">
          <CardTitle className="text-base">Informations</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 px-4 pb-4 sm:grid-cols-2 lg:grid-cols-3">
          <InfoRow label="Nom" value={conducteur.nom} />
          <InfoRow label="Prénom" value={conducteur.prenom ?? '—'} />
          <InfoRow label="Téléphone" value={conducteur.telephone ?? '—'} />
          <InfoRow label="Email" value={conducteur.email ?? '—'} />
          <InfoRow
            label="Véhicule"
            value={vehicule ? [vehicule.marque, vehicule.modele].filter(Boolean).join(' ') || vehicule.immatriculation : '—'}
          />
          <InfoRow label="Numéro de permis" value={conducteur.numero_permis ?? '—'} />
          <div className="space-y-1">
            <p className="text-muted-foreground text-xs">Statut</p>
            {conducteur.est_actif ? (
              <Badge className="bg-primary/10 text-primary rounded-sm border-transparent">
                Actif
              </Badge>
            ) : (
              <Badge variant="destructive" className="rounded-sm">
                Inactif
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="px-4 py-4">
          <CardTitle className="text-base">Historique des affectations</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 px-4 pb-4">
          {affectationsLoading ? (
            <Skeleton className="h-16 w-full rounded-xl" />
          ) : affectationsError ? (
            <p className="text-muted-foreground text-sm">Impossible de charger les périodes d’affectation.</p>
          ) : (affectationsData?.results.length ?? 0) === 0 ? (
            <p className="text-muted-foreground text-sm">Ce conducteur n’a pas encore d’affectation.</p>
          ) : (
            affectationsData?.results.map((affectation) => {
              const status = getAssignmentStatus(affectation.date_debut, affectation.date_fin)
              const affectationVehicule = vehiculesData?.results.find((item) => item.id === affectation.vehicule)
              const vehiculeLabel = affectationVehicule
                ? [affectationVehicule.marque, affectationVehicule.modele].filter(Boolean).join(' ') || affectationVehicule.immatriculation
                : affectation.vehicule_display || 'Véhicule'

              return (
                <div key={affectation.id} className="rounded-xl border p-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className="text-sm font-medium">{vehiculeLabel}</p>
                    <Badge className={status === 'En cours' ? 'bg-primary/10 text-primary rounded-sm border-transparent' : 'rounded-sm'}>
                      {status}
                    </Badge>
                  </div>
                  <p className="text-muted-foreground mt-1 text-sm">
                    Du {formatDate(affectation.date_debut)} au {formatDate(affectation.date_fin, 'Sans date de fin')}
                  </p>
                  <p className="text-muted-foreground mt-1 text-xs">
                    Durée : {getDuration(affectation.date_debut, affectation.date_fin)}
                  </p>
                </div>
              )
            })
          )}
        </CardContent>
      </Card>

      <ConducteurFormDialog
        open={formOpen}
        editing
        initial={toFormValues(conducteur)}
        vehicules={vehiculesData?.results ?? []}
        loading={submitLoading}
        onClose={() => setFormOpen(false)}
        onSubmit={(values) => void handleEdit(values)}
      />

      <ConfirmDialog
        open={confirmOpen}
        title="Supprimer le conducteur"
        description={`Voulez-vous vraiment supprimer « ${conducteur.prenom ?? ''} ${conducteur.nom} » ?`}
        loading={deleteMutation.isPending}
        onConfirm={() => void handleDelete()}
        onClose={() => setConfirmOpen(false)}
      />
    </div>
  )
}
