// Détail d'une affectation conducteur ↔ véhicule.
import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useSpaceRoutes } from '@/hooks'
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react'
import { ActionMenu, ConfirmDialog, EmptyState, PageHeader } from '@/components/common'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/components/ui/toast'
import { useConducteurList } from '../../drivers/hooks'
import { useVehiculeList } from '../../vehicles/hooks'
import { AffectationFormDialog } from '../components'
import {
  useAffectationDetail,
  useDeleteAffectation,
  useUpdateAffectation,
} from '../hooks'
import type {
  AffectationConducteur,
  AffectationFormValues,
  ConducteurRef,
  VehiculeRef,
} from '../types'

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

function formatDate(value: string | null): string {
  if (!value) return 'Illimitée'
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' }).format(new Date(value))
}

function toFormValues(affectation: AffectationConducteur): AffectationFormValues {
  return {
    conducteur: affectation.conducteur,
    vehicule: affectation.vehicule,
    date_debut: affectation.date_debut,
    date_fin: affectation.date_fin,
    est_principal: affectation.est_principal,
  }
}

interface AffectationDetailPageProps {
  /** Identifiant fourni par une modale ; la route reste la source par défaut. */
  id?: string
  /** Masque l'en-tête de page et le retour (rendu embarqué dans une modale). */
  embedded?: boolean
  /** Ferme la modale parente après une suppression réussie (mode embarqué). */
  onClose?: () => void
}

export function AffectationDetailPage({
  id: idProp,
  embedded = false,
  onClose,
}: AffectationDetailPageProps = {}) {
  const { id: routeId } = useParams<{ id: string }>()
  const id = idProp ?? routeId ?? null
  const navigate = useNavigate()
  const routes = useSpaceRoutes()
  const { toast } = useToast()
  const flotteAssignmentsTab = `${routes.flotte!}?tab=affectations`
  const numericId = id ? Number(id) : null

  const { data: affectation, isLoading, isError } = useAffectationDetail(numericId)
  const updateMutation = useUpdateAffectation()
  const deleteMutation = useDeleteAffectation()

  const { data: conducteursData } = useConducteurList({ page_size: 100, ordering: 'nom' })
  const { data: vehiculesData } = useVehiculeList({ page_size: 100, ordering: 'immatriculation' })

  const conducteurs: ConducteurRef[] = useMemo(
    () =>
      (conducteursData?.results ?? []).map((conducteur) => ({
        id: conducteur.id,
        label: `${conducteur.prenom ?? ''} ${conducteur.nom}`.trim(),
      })),
    [conducteursData],
  )

  const vehicules: VehiculeRef[] = useMemo(
    () =>
      (vehiculesData?.results ?? []).map((vehicule) => ({
        id: vehicule.id,
        label: `${vehicule.immatriculation}${vehicule.marque ? ` — ${vehicule.marque}` : ''}`,
      })),
    [vehiculesData],
  )

  const [formOpen, setFormOpen] = useState(false)
  const [submitLoading, setSubmitLoading] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)

  const handleEdit = async (values: AffectationFormValues) => {
    if (numericId === null) return
    setSubmitLoading(true)
    try {
      await updateMutation.mutateAsync({ id: numericId, values })
      toast.success('Affectation mise à jour')
      setFormOpen(false)
    } catch {
      toast.error('Mise à jour impossible')
    } finally {
      setSubmitLoading(false)
    }
  }

  const handleDelete = async () => {
    if (numericId === null) return
    try {
      await deleteMutation.mutateAsync(numericId)
      toast.success('Affectation supprimée')
      if (embedded && onClose) onClose()
      else navigate(flotteAssignmentsTab)
    } catch {
      toast.error('Suppression impossible')
      setConfirmOpen(false)
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-4 p-3">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    )
  }

  if (isError || !affectation) {
    return (
      <div className="space-y-4 p-3">
        {embedded ? null : <PageHeader title="Affectation introuvable" />}
        <EmptyState
          title="Cette affectation n'existe pas ou n'est plus rattachée à votre compte"
          action={
            embedded ? undefined : (
              <Button
                onClick={() => navigate(flotteAssignmentsTab)}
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
          title={`${affectation.conducteur_display} → ${affectation.vehicule_display}`}
          subtitle="Affectation conducteur / véhicule"
          actions={
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                onClick={() => navigate(flotteAssignmentsTab)}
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
          <InfoRow label="Conducteur" value={affectation.conducteur_display} />
          <InfoRow label="Véhicule" value={affectation.vehicule_display} />
          <InfoRow label="Date de début" value={formatDate(affectation.date_debut)} />
          <InfoRow label="Date de fin" value={formatDate(affectation.date_fin)} />
          <div className="space-y-1">
            <p className="text-muted-foreground text-xs">Affectation principale</p>
            {affectation.est_principal ? (
              <Badge className="bg-primary/10 text-primary rounded-sm border-transparent">
                Oui
              </Badge>
            ) : (
              <Badge variant="secondary" className="rounded-sm">
                Non
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>

      <AffectationFormDialog
        open={formOpen}
        editing
        initial={toFormValues(affectation)}
        loading={submitLoading}
        conducteurs={conducteurs}
        vehicules={vehicules}
        onClose={() => setFormOpen(false)}
        onSubmit={(values) => void handleEdit(values)}
      />

      <ConfirmDialog
        open={confirmOpen}
        title="Supprimer l'affectation"
        description="Voulez-vous vraiment supprimer cette affectation ?"
        loading={deleteMutation.isPending}
        onConfirm={() => void handleDelete()}
        onClose={() => setConfirmOpen(false)}
      />
    </div>
  )
}
