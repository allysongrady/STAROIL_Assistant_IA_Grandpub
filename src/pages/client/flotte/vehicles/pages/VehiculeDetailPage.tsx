// Détail d'un véhicule + attribution du profil de consommation (Partie 3.4).
// Profils de consommation masqué de l'interface (code conservé en commentaire).
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useSpaceRoutes } from '@/hooks'
// Profils de consommation masqué de l'interface (code conservé en commentaire).
// import { useClientPaths, useSpaceRoutes } from '@/hooks'
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react'
// Profils de consommation masqué de l'interface (code conservé en commentaire).
// import { ArrowLeft, Pencil, Save, Trash2 } from 'lucide-react'
import { ActionMenu, ConfirmDialog, EmptyState, PageHeader } from '@/components/common'
// Profils de consommation masqué de l'interface (code conservé en commentaire).
// import { SelectField } from '@/components/forms'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/components/ui/toast'
import { VehiculeFormDialog } from '../components'
import {
  // Profils de consommation masqué de l'interface (code conservé en commentaire).
  // useAssignProfilConsommation,
  useDeleteVehicule,
  // useProfilList,
  useTypeCarburantList,
  useUpdateVehicule,
  useVehiculeDetail,
} from '../hooks'
import type { Vehicule, VehiculeFormValues } from '../types'

interface InfoRowProps {
  label: string
  value: string
  mono?: boolean
}

function InfoRow({ label, value, mono }: InfoRowProps) {
  return (
    <div className="space-y-1">
      <p className="text-muted-foreground text-xs">{label}</p>
      <p className={mono ? 'font-mono text-sm font-semibold tracking-[0.1em]' : 'text-sm font-medium'}>
        {value}
      </p>
    </div>
  )
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(value),
  )
}

function toFormValues(vehicule: Vehicule): VehiculeFormValues {
  return {
    immatriculation: vehicule.immatriculation,
    marque: vehicule.marque,
    modele: vehicule.modele,
    tag_qr: vehicule.tag_qr,
    annee_fabrication: vehicule.annee_fabrication,
    type_carburant: vehicule.type_carburant,
    profil: vehicule.profil,
    dotation_volume: vehicule.dotation_volume,
    est_actif: vehicule.est_actif,
  }
}

interface VehiculeDetailPageProps {
  /** Identifiant fourni par une modale ; la route reste la source par défaut. */
  id?: string
  /** Masque l'en-tête de page et le retour (rendu embarqué dans une modale). */
  embedded?: boolean
  /** Ferme la modale parente après une suppression réussie (mode embarqué). */
  onClose?: () => void
}

export function VehiculeDetailPage({
  id: idProp,
  embedded = false,
  onClose,
}: VehiculeDetailPageProps = {}) {
  const { id: routeId } = useParams<{ id: string }>()
  const id = idProp ?? routeId ?? null
  const navigate = useNavigate()
  const routes = useSpaceRoutes()
  // Profils de consommation masqué de l'interface (code conservé en commentaire).
  // const { moduleVariation } = useClientPaths()
  // const showProfiles = moduleVariation('flotte').features?.profiles === true
  const { toast } = useToast()
  const flotteVehiclesTab = `${routes.flotte!}?tab=vehicules`

  const { data: vehicule, isLoading, isError } = useVehiculeDetail(id)
  // Profils de consommation masqué de l'interface (code conservé en commentaire).
  // const { data: profils = [] } = useProfilList(showProfiles)
  const profils: never[] = []
  const { data: typesCarburant = [] } = useTypeCarburantList()
  const updateMutation = useUpdateVehicule()
  // Profils de consommation masqué de l'interface (code conservé en commentaire).
  // const assignMutation = useAssignProfilConsommation()
  const deleteMutation = useDeleteVehicule()

  const [formOpen, setFormOpen] = useState(false)
  const [submitLoading, setSubmitLoading] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  /* Profils de consommation masqué de l'interface (code conservé en commentaire).
  // Profil sélectionné : la valeur éditée prend le pas sur celle du véhicule tant
  // qu'elles divergent, sans effet de resynchronisation.
  const [profilOverride, setProfilOverride] = useState<{ vehiculeId: string; value: string } | null>(
    null,
  )
  const profilSelection =
    profilOverride?.vehiculeId === id ? profilOverride.value : (vehicule?.profil ?? '')
  const setProfilSelection = (value: string) => setProfilOverride({ vehiculeId: id ?? '', value })
  */

  const handleEdit = async (values: VehiculeFormValues) => {
    if (!id) return
    setSubmitLoading(true)
    try {
      await updateMutation.mutateAsync({ id, values })
      toast.success('Véhicule mis à jour', values.immatriculation)
      setFormOpen(false)
    } catch {
      toast.error('Mise à jour impossible')
    } finally {
      setSubmitLoading(false)
    }
  }

  /* Profils de consommation masqué de l'interface (code conservé en commentaire).
  const handleAssignProfil = async () => {
    if (!id || !vehicule) return
    try {
      await assignMutation.mutateAsync({ id, profilId: profilSelection || null })
      toast.success('Profil de consommation mis à jour')
    } catch {
      toast.error("L'attribution du profil a échoué")
    }
  }
  */

  const handleDelete = async () => {
    if (!id) return
    try {
      await deleteMutation.mutateAsync(id)
      toast.success('Véhicule supprimé', vehicule?.immatriculation)
      if (embedded && onClose) onClose()
      else navigate(flotteVehiclesTab)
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

  if (isError || !vehicule) {
    return (
      <div className="space-y-4 p-3">
        {embedded ? null : <PageHeader title="Véhicule introuvable" />}
        <EmptyState
          title="Ce véhicule n'existe pas ou n'est plus rattaché à votre compte"
          action={
            embedded ? undefined : (
              <Button onClick={() => navigate(flotteVehiclesTab)} className="cursor-pointer">
                Retour à la liste
              </Button>
            )
          }
        />
      </div>
    )
  }

  /* Profils de consommation masqué de l'interface (code conservé en commentaire).
  const profilChanged = profilSelection !== (vehicule.profil ?? '')
  */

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
          title={vehicule.immatriculation}
          subtitle={`${vehicule.marque ?? ''} ${vehicule.modele ?? ''}`.trim() || 'Véhicule'}
          actions={
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                onClick={() => navigate(flotteVehiclesTab)}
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
          <InfoRow label="Immatriculation" value={vehicule.immatriculation} mono />
          <InfoRow label="Marque" value={vehicule.marque ?? '—'} />
          <InfoRow label="Modèle" value={vehicule.modele ?? '—'} />
          <InfoRow label="Tag QR" value={vehicule.tag_qr ?? '—'} mono />
          <InfoRow label="Année de fabrication" value={vehicule.annee_fabrication?.toString() ?? '—'} />
          <InfoRow label="Type de carburant" value={vehicule.type_carburant_display || '—'} />
          {/* Profils de consommation masqué de l'interface (code conservé en commentaire).
          {showProfiles && (
            <InfoRow label="Dotation volume" value={vehicule.dotation_volume ?? '—'} />
          )} */}
          <div className="space-y-1">
            <p className="text-muted-foreground text-xs">Statut</p>
            {vehicule.est_actif ? (
              <Badge className="bg-primary/10 text-primary rounded-sm border-transparent">Actif</Badge>
            ) : (
              <Badge variant="destructive" className="rounded-sm">Inactif</Badge>
            )}
          </div>
          <div className="space-y-1">
            <p className="text-muted-foreground text-xs">Dernière mise à jour</p>
            <p className="text-sm font-medium">{formatDate(vehicule.updated_at)}</p>
          </div>
        </CardContent>
      </Card>

      {/* Profils de consommation masqué de l'interface (code conservé en commentaire).
      {showProfiles && (
        <Card>
          <CardHeader className="flex-row items-center justify-between gap-3 px-4 py-4">
            <CardTitle className="text-base">Profil de consommation</CardTitle>
            {vehicule.profil_display && (
              <Badge
                variant="secondary"
                className="bg-primary/10 text-primary rounded-sm border-transparent"
              >
                {vehicule.profil_display}
              </Badge>
            )}
          </CardHeader>
          <CardContent className="flex flex-wrap items-end gap-3 px-4 pb-4">
            <SelectField
              id="vehicule-profil-selection"
              label="Attribuer un profil"
              wrapperClassName="w-full max-w-sm"
              placeholder="— Aucun profil —"
              value={profilSelection}
              options={profils.map((profil) => ({ value: profil.id, label: profil.nom }))}
              onValueChange={setProfilSelection}
            />
            <Button
              onClick={() => void handleAssignProfil()}
              disabled={!profilChanged || assignMutation.isPending}
              className="cursor-pointer"
            >
              <Save className="size-4" aria-hidden="true" />
              {assignMutation.isPending ? 'Enregistrement…' : 'Affecter'}
            </Button>
          </CardContent>
        </Card>
      )} */}

      <VehiculeFormDialog
        open={formOpen}
        editing
        initial={toFormValues(vehicule)}
        loading={submitLoading}
        typesCarburant={typesCarburant}
        profils={profils}
        onClose={() => setFormOpen(false)}
        onSubmit={(values) => void handleEdit(values)}
      />

      <ConfirmDialog
        open={confirmOpen}
        title="Supprimer le véhicule"
        description={`Voulez-vous vraiment supprimer le véhicule « ${vehicule.immatriculation} » ? Cette action est irréversible.`}
        loading={deleteMutation.isPending}
        onConfirm={() => void handleDelete()}
        onClose={() => setConfirmOpen(false)}
      />
    </div>
  )
}
