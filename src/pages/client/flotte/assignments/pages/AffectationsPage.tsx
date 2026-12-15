// Affectations conducteur ↔ véhicule (Partie 3.3).
import { useEffect, useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Eye, Pencil, Trash2 } from 'lucide-react'
import { ReusableTable, type ReusableTableColumn } from '@/components/shared'
import { ConfirmDialog, DetailModal } from '@/components/common'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/components/ui/toast'
import { useListParams } from '@/hooks'
import { conducteurQueryKeys, useConducteurList } from '../../drivers/hooks'
import { syncConducteur } from '../../drivers/services'
import { useVehiculeList } from '../../vehicles/hooks'
import { AffectationFormDialog } from '../components'
import { AffectationDetailPage } from './AffectationDetailPage'
import {
  useAffectationList,
  useCreateAffectation,
  useDeleteAffectation,
  useUpdateAffectation,
} from '../hooks'
import {
  emptyAffectationForm,
  type AffectationConducteur,
  type AffectationFormValues,
  type ConducteurRef,
  type VehiculeRef,
} from '../types'

interface AffectationsFilters extends Record<string, unknown> {
  conducteur: string
  vehicule: string
}

function formatDate(value: string | null): string {
  if (!value) return '—'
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

export function AffectationsPage({
  registerCreate,
}: {
  registerCreate?: (handler: () => void) => void
}) {
  const [detailId, setDetailId] = useState<string | null>(null)
  const { toast } = useToast()
  const queryClient = useQueryClient()
  const {
    page,
    pageSize,
    sort,
    setSort,
    filters,
    setFilters,
    resetPage,
    setPage,
    setPageSize,
  } = useListParams<AffectationsFilters>({ conducteur: '', vehicule: '' })

  const [formOpen, setFormOpen] = useState(false)
  const [formKey, setFormKey] = useState(0)
  const [submitLoading, setSubmitLoading] = useState(false)
  const [editing, setEditing] = useState<{ id: number; values: AffectationFormValues } | null>(null)
  const [deleting, setDeleting] = useState<{ id: number; label: string } | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  const { data, isLoading, isError, error, refetch } = useAffectationList({
    ordering: sort ?? '-created_at',
    page,
    page_size: pageSize,
    conducteur: filters.conducteur || undefined,
    vehicule: filters.vehicule || undefined,
  })

  // Listes de référence pour les sélecteurs du formulaire.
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

  const createMutation = useCreateAffectation()
  const updateMutation = useUpdateAffectation()
  const deleteMutation = useDeleteAffectation()

  const affectations = data?.results ?? []
  const total = data?.count ?? 0

  const openCreate = () => {
    setEditing(null)
    setFormKey((key) => key + 1)
    setFormOpen(true)
  }

  useEffect(() => {
    if (!registerCreate) return
    registerCreate(openCreate)
    return () => registerCreate(() => {})
  }, [registerCreate, openCreate])

  const openEdit = (affectation: AffectationConducteur) => {
    setEditing({ id: affectation.id, values: toFormValues(affectation) })
    setFormKey((key) => key + 1)
    setFormOpen(true)
  }

  const handleCreate = async (values: AffectationFormValues) => {
    setSubmitLoading(true)
    try {
      const created = await createMutation.mutateAsync(values)
      toast.success('Affectation créée')

      // Second appel : PATCH du conducteur avec le véhicule affecté (UUID
      // accepté depuis le correctif backend), puis revalidation des listes.
      // Le hook de création a déjà revalidé la liste Affectations ; on
      // revalide aussi celle des Conducteurs. Un échec de ce 2ᵉ appel n'annule
      // PAS le succès de l'affectation : il est signalé à part.
      const conducteurId = created?.conducteur ?? values.conducteur
      const vehiculeId = created?.vehicule ?? values.vehicule
      try {
        await syncConducteur(conducteurId, vehiculeId)
      } catch (syncError) {
        toast.error(
          'Affectation créée, mais la mise à jour du conducteur a échoué',
          syncError instanceof Error
            ? syncError.message
            : 'Rafraîchissez la liste des conducteurs.',
        )
      } finally {
        void queryClient.invalidateQueries({ queryKey: conducteurQueryKeys.all })
      }

      setFormOpen(false)
      resetPage()
    } catch (error) {
      toast.error(
        'Création impossible',
        error instanceof Error
          ? error.message
          : 'Vérifiez le conducteur et le véhicule choisis.',
      )
    } finally {
      setSubmitLoading(false)
    }
  }

  const handleEdit = async (values: AffectationFormValues) => {
    if (!editing) return
    setSubmitLoading(true)
    try {
      await updateMutation.mutateAsync({ id: editing.id, values })
      toast.success('Affectation mise à jour')
      setFormOpen(false)
    } catch (error) {
      toast.error(
        'Mise à jour impossible',
        error instanceof Error ? error.message : 'Une erreur inattendue est survenue.',
      )
    } finally {
      setSubmitLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!deleting) return
    setDeleteLoading(true)
    try {
      await deleteMutation.mutateAsync(deleting.id)
      toast.success('Affectation supprimée', deleting.label)
      setDeleting(null)
      resetPage()
    } catch (error) {
      toast.error(
        'Suppression impossible',
        error instanceof Error ? error.message : 'Une erreur inattendue est survenue.',
      )
    } finally {
      setDeleteLoading(false)
    }
  }

  const columns: ReusableTableColumn<AffectationConducteur>[] = [
    {
      key: 'conducteur_display',
      header: 'Conducteur',
      sortable: true,
      render: (affectation) => <span className="font-medium">{affectation.conducteur_display}</span>,
    },
    {
      key: 'vehicule_display',
      header: 'Véhicule',
      sortable: true,
      render: (affectation) => (
        <span className="font-mono text-xs">{affectation.vehicule_display}</span>
      ),
    },
    {
      key: 'date_debut',
      header: 'Début',
      className: 'hidden md:table-cell',
      render: (affectation) => <span className="text-xs">{formatDate(affectation.date_debut)}</span>,
    },
    {
      key: 'date_fin',
      header: 'Fin',
      className: 'hidden md:table-cell',
      render: (affectation) => <span className="text-xs">{formatDate(affectation.date_fin)}</span>,
    },
    {
      key: 'est_principal',
      header: 'Principal',
      render: (affectation) =>
        affectation.est_principal ? (
          <Badge className="bg-primary/10 text-primary rounded-sm border-transparent">Oui</Badge>
        ) : (
          <Badge variant="secondary" className="rounded-sm">Non</Badge>
        ),
    },
  ]

  return (
    <div className="space-y-4 p-3">
      <ReusableTable
        columns={columns}
        data={affectations}
        rowKey="id"
        searchable={false}
        selectFilters={[
          {
            key: 'conducteur',
            label: 'Conducteur',
            value: filters.conducteur,
            options: conducteurs.map((conducteur) => ({ value: String(conducteur.id), label: conducteur.label })),
            allValue: '',
            allLabel: 'Tous les conducteurs',
            onChange: (value) => {
              setFilters({ ...filters, conducteur: value })
              resetPage()
            },
          },
          {
            key: 'vehicule',
            label: 'Véhicule',
            value: filters.vehicule,
            options: vehicules.map((vehicule) => ({ value: String(vehicule.id), label: vehicule.label })),
            allValue: '',
            allLabel: 'Tous les véhicules',
            onChange: (value) => {
              setFilters({ ...filters, vehicule: value })
              resetPage()
            },
          },
        ]}
        selectable={false}
        sort={sort ?? null}
        onSortChange={(value) => {
          setSort(value ?? undefined)
          resetPage()
        }}
        pagination={{ total, page, pageSize, onPageChange: setPage, onPageSizeChange: setPageSize }}
        loading={isLoading}
        error={isError ? (error ?? true) : undefined}
        errorTitle="Impossible de charger les affectations"
        onRetry={() => void refetch()}
        emptyMessage="Aucune affectation pour le moment. Affectez un conducteur à un véhicule pour activer ses cartes."
        exportFilename="Affectations"
        exportRows={affectations}
        exportColumns={[
          { label: "Conducteur", value: (a) => a.conducteur_display ?? "—" },
          { label: "Véhicule", value: (a) => a.vehicule_display ?? "—" },
          { label: "Début", value: (a) => formatDate(a.date_debut) },
          { label: "Fin", value: (a) => formatDate(a.date_fin) },
          { label: "Principal", value: (a) => (a.est_principal ? "Oui" : "Non") },
        ]}
        rowActions={[
          {
            label: "Voir les détails",
            icon: Eye,
            onClick: (affectation) => setDetailId(String(affectation.id)),
          },
          {
            label: 'Modifier',
            icon: Pencil,
            onClick: openEdit,
          },
          {
            label: 'Supprimer',
            icon: Trash2,
            destructive: true,
            onClick: (affectation) =>
              setDeleting({
                id: affectation.id,
                label: `${affectation.conducteur_display} ↔ ${affectation.vehicule_display}`,
              }),
          },
        ]}
      />

      <AffectationFormDialog
        key={formKey}
        open={formOpen}
        editing={editing !== null}
        initial={editing?.values ?? emptyAffectationForm}
        loading={submitLoading}
        conducteurs={conducteurs}
        vehicules={vehicules}
        onClose={() => setFormOpen(false)}
        onSubmit={(values) => void (editing ? handleEdit(values) : handleCreate(values))}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Supprimer l'affectation"
        description={`Voulez-vous vraiment supprimer l'affectation « ${deleting?.label ?? ''} » ?`}
        loading={deleteLoading}
        onConfirm={() => void handleDelete()}
        onClose={() => setDeleting(null)}
      />

      <DetailModal
        open={detailId !== null}
        onClose={() => setDetailId(null)}
        title="Détail de l'affectation"
      >
        {detailId !== null ? (
          <AffectationDetailPage
            id={detailId}
            embedded
            onClose={() => setDetailId(null)}
          />
        ) : null}
      </DetailModal>
    </div>
  )
}
