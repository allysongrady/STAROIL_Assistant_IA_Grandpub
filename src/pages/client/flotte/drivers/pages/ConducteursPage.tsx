// Conducteurs (Partie 3.2) : liste des conducteurs du client connecté.
import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { useSpaceRoutes } from '@/hooks'
import { Eye, Link2, Pencil, Trash2 } from 'lucide-react'
import { ReusableTable, type ReusableTableColumn } from '@/components/shared'
import { ConfirmDialog, DetailModal } from '@/components/common'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/components/ui/toast'
import { useListParams } from '@/hooks'
import { ConducteurFormDialog } from '../components'
import { ConducteurDetailPage } from './ConducteurDetailPage'
import {
  conducteurQueryKeys,
  useConducteurList,
  useCreateConducteur,
  useDeleteConducteur,
  useUpdateConducteur,
} from '../hooks'
import { syncConducteur } from '../services'
import { emptyConducteurForm, type Conducteur, type ConducteurFormValues } from '../types'
import { useVehiculeList } from '@/pages/client/flotte/vehicles/hooks'
import { AffectationFormDialog } from '@/pages/client/flotte/assignments/components'
import { useCreateAffectation } from '@/pages/client/flotte/assignments/hooks'
import {
  emptyAffectationForm,
  type AffectationFormValues,
  type ConducteurRef,
  type VehiculeRef,
} from '@/pages/client/flotte/assignments/types'

interface ConducteursFilters extends Record<string, unknown> {
  est_actif: string
}

const ACTIVE_OPTIONS = [
  { value: '', label: 'Tous les statuts' },
  { value: 'true', label: 'Actifs' },
  { value: 'false', label: 'Inactifs' },
]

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

export function ConducteursPage({
  registerCreate,
}: {
  registerCreate?: (handler: () => void) => void
}) {
  const navigate = useNavigate()
  const routes = useSpaceRoutes()
  const [detailId, setDetailId] = useState<string | null>(null)
  const { toast } = useToast()
  const queryClient = useQueryClient()
  const {
    page,
    pageSize,
    search,
    setSearch,
    sort,
    setSort,
    filters,
    setFilters,
    resetPage,
    setPage,
    setPageSize,
  } = useListParams<ConducteursFilters>({ est_actif: 'true' })

  const [formOpen, setFormOpen] = useState(false)
  const [formKey, setFormKey] = useState(0)
  const [submitLoading, setSubmitLoading] = useState(false)
  const [affectationOpen, setAffectationOpen] = useState(false)
  const [affectationInitial, setAffectationInitial] = useState<AffectationFormValues>(emptyAffectationForm)
  const [affectationKey, setAffectationKey] = useState(0)
  const [affectationLoading, setAffectationLoading] = useState(false)
  const [editing, setEditing] = useState<{ id: string; values: ConducteurFormValues } | null>(null)
  const [deleting, setDeleting] = useState<{ id: string; label: string } | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  const { data, isLoading, isError, error, refetch } = useConducteurList({
    search: search.trim() || undefined,
    ordering: sort,
    page,
    page_size: pageSize,
    est_actif: filters.est_actif === '' ? undefined : filters.est_actif === 'true',
  })
  const createMutation = useCreateConducteur()
  const { data: vehiculesData } = useVehiculeList({ page_size: 200 })
  const updateMutation = useUpdateConducteur()
  const deleteMutation = useDeleteConducteur()
  const createAffectationMutation = useCreateAffectation()

  const conducteurs = data?.results ?? []
  const total = data?.count ?? 0
  const affectationConducteurs: ConducteurRef[] = conducteurs.map((conducteur) => ({
    id: conducteur.id,
    label: `${conducteur.prenom ?? ''} ${conducteur.nom}`.trim(),
  }))
  const affectationVehicules: VehiculeRef[] = (vehiculesData?.results ?? []).map((vehicule) => ({
    id: vehicule.id,
    label: vehicule.marque || vehicule.immatriculation,
  }))

  const vehiculeLabel = (id: string | null) => {
    if (!id) return '—'
    const vehicule = vehiculesData?.results.find((item) => item.id === id)
    if (!vehicule) return '—'
    return [vehicule.marque, vehicule.modele].filter(Boolean).join(' ') || vehicule.immatriculation
  }

  const openAffectation = (conducteur: Conducteur) => {
    setAffectationInitial({
      ...emptyAffectationForm,
      conducteur: conducteur.id,
      vehicule: conducteur.vehicule ?? '',
    })
    setAffectationKey((key) => key + 1)
    setAffectationOpen(true)
  }

  const handleCreateAffectation = async (values: AffectationFormValues) => {
    setAffectationLoading(true)
    try {
      const created = await createAffectationMutation.mutateAsync(values)
      toast.success('Affectation créée')

      // Second appel : PATCH du conducteur avec le véhicule affecté (UUID
      // accepté depuis le correctif backend), puis revalidation des listes.
      // Le hook de création a déjà revalidé la liste Affectations. Un échec
      // de ce 2ᵉ appel n'annule PAS le succès de l'affectation.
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

      setAffectationOpen(false)
      navigate(`${routes.flotte!}?tab=conducteurs`)
    } catch (error) {
      toast.error('Création impossible', error instanceof Error ? error.message : 'Vérifiez le véhicule sélectionné.')
    } finally {
      setAffectationLoading(false)
    }
  }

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

  const openEdit = (conducteur: Conducteur) => {
    setEditing({ id: conducteur.id, values: toFormValues(conducteur) })
    setFormKey((key) => key + 1)
    setFormOpen(true)
  }

  const handleCreate = async (values: ConducteurFormValues) => {
    setSubmitLoading(true)
    try {
      await createMutation.mutateAsync(values)
      toast.success('Conducteur créé', `${values.prenom ?? ''} ${values.nom}`.trim())
      setFormOpen(false)
      resetPage()
    } catch (error) {
      toast.error(
        'Création impossible',
        error instanceof Error ? error.message : 'Veuillez vérifier les informations saisies.',
      )
    } finally {
      setSubmitLoading(false)
    }
  }

  const handleEdit = async (values: ConducteurFormValues) => {
    if (!editing) return
    setSubmitLoading(true)
    try {
      await updateMutation.mutateAsync({ id: editing.id, values })
      toast.success('Conducteur mis à jour', `${values.prenom ?? ''} ${values.nom}`.trim())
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
      toast.success('Conducteur supprimé', deleting.label)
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

  const columns: ReusableTableColumn<Conducteur>[] = [
    {
      key: 'nom',
      header: 'Nom',
      sortable: true,
      render: (conducteur) => <span className="font-medium">{conducteur.nom}</span>,
    },
    {
      key: 'prenom',
      header: 'Prénom',
      sortable: true,
      render: (conducteur) => conducteur.prenom ?? '—',
    },
    {
      key: 'telephone',
      header: 'Téléphone',
      className: 'hidden md:table-cell',
      render: (conducteur) => <span className="text-xs">{conducteur.telephone ?? '—'}</span>,
    },
    {
      key: 'email',
      header: 'Email',
      className: 'hidden lg:table-cell',
      render: (conducteur) => <span className="text-xs">{conducteur.email ?? '—'}</span>,
    },
    {
      key: 'numero_permis',
      header: 'N° permis',
      className: 'hidden xl:table-cell',
      render: (conducteur) => <span className="font-mono text-xs">{conducteur.numero_permis ?? '—'}</span>,
    },
    {
      key: 'vehicule',
      header: 'Véhicule',
      accessor: (conducteur) => vehiculeLabel(conducteur.vehicule),
      render: (conducteur) => vehiculeLabel(conducteur.vehicule),
    },
    {
      key: 'est_actif',
      header: 'Actif',
      render: (conducteur) =>
        conducteur.est_actif ? (
          <Badge className="bg-primary/10 text-primary rounded-sm border-transparent">Oui</Badge>
        ) : (
          <Badge variant="destructive" className="rounded-sm">Non</Badge>
        ),
    },
  ]

  return (
    <div className="space-y-4 p-3">
      <ReusableTable
        columns={columns}
        data={conducteurs}
        rowKey="id"
        searchable
        searchValue={search}
        onSearchChange={(value) => {
          setSearch(value)
          resetPage()
        }}
        searchPlaceholder="Nom, prénom, email, téléphone…"
        selectFilters={[
          {
            key: 'est_actif',
            label: 'Statut',
            value: filters.est_actif,
            options: ACTIVE_OPTIONS.filter((option) => option.value !== ''),
            allValue: '',
            allLabel: 'Tous les statuts',
            onChange: (value) => {
              setFilters({ est_actif: value })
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
        errorTitle="Impossible de charger les conducteurs"
        onRetry={() => void refetch()}
        emptyMessage="Aucun conducteur pour le moment. Ajoutez un conducteur pour l’affecter à un véhicule."
        exportFilename="Conducteurs"
        exportRows={conducteurs}
        exportColumns={[
          { label: "Nom", value: (c) => c.nom ?? "" },
          { label: "Prénom", value: (c) => c.prenom ?? "—" },
          { label: "Téléphone", value: (c) => c.telephone ?? "—" },
          { label: "Email", value: (c) => c.email ?? "—" },
          { label: "N° permis", value: (c) => c.numero_permis ?? "—" },
          { label: "Véhicule", value: (c) => vehiculeLabel(c.vehicule) },
          { label: "Actif", value: (c) => (c.est_actif ? "Oui" : "Non") },
        ]}
        rowActions={[
          {
            label: 'Affectation',
            icon: Link2,
            onClick: openAffectation,
          },
          {
            label: 'Voir les détails',
            icon: Eye,
            onClick: (conducteur) => setDetailId(conducteur.id),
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
            onClick: (conducteur) =>
              setDeleting({
                id: conducteur.id,
                label: `${conducteur.prenom ?? ''} ${conducteur.nom}`.trim(),
              }),
          },
        ]}
      />

      <ConducteurFormDialog
        key={formKey}
        open={formOpen}
        editing={editing !== null}
        initial={editing?.values ?? emptyConducteurForm}
        vehicules={vehiculesData?.results ?? []}
        loading={submitLoading}
        onClose={() => setFormOpen(false)}
        onSubmit={(values) => void (editing ? handleEdit(values) : handleCreate(values))}
      />

      <AffectationFormDialog
        key={affectationKey}
        open={affectationOpen}
        initial={affectationInitial}
        conducteurLocked
        loading={affectationLoading}
        conducteurs={affectationConducteurs}
        vehicules={affectationVehicules}
        onClose={() => setAffectationOpen(false)}
        onSubmit={(values) => void handleCreateAffectation(values)}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Supprimer le conducteur"
        description={`Voulez-vous vraiment supprimer le conducteur « ${deleting?.label ?? ''} » ?`}
        loading={deleteLoading}
        onConfirm={() => void handleDelete()}
        onClose={() => setDeleting(null)}
      />

      <DetailModal
        open={detailId !== null}
        onClose={() => setDetailId(null)}
        title="Détail du conducteur"
      >
        {detailId !== null ? (
          <ConducteurDetailPage
            id={detailId}
            embedded
            onClose={() => setDetailId(null)}
          />
        ) : null}
      </DetailModal>
    </div>
  )
}
