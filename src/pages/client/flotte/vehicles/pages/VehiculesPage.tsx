// Véhicules : liste des véhicules, avec pagination et filtres gérés par le
// serveur (GET /api/v1/clients/vehicules/). Le profil de consommation et la
// dotation ne sont affichés que pour les comptes entreprise (variation
// `features.profiles` du module `flotte`).
import { useEffect, useState } from 'react'
// Profils de consommation masqué de l'interface (code conservé en commentaire).
// import { useClientPaths, useSpaceRoutes } from '@/hooks'
import { Eye, Pencil, Trash2 } from 'lucide-react'
import { ReusableTable, type ReusableTableColumn } from '@/components/shared'
import { ConfirmDialog, DetailModal } from '@/components/common'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/components/ui/toast'
import { useListParams } from '@/hooks'
import { VehiculeFormDialog } from '../components'
import { VehiculeDetailPage } from './VehiculeDetailPage'
import {
  useCreateVehicule,
  useDeleteVehicule,
  // Profils de consommation masqué de l'interface (code conservé en commentaire).
  // useProfilList,
  useTypeCarburantList,
  useUpdateVehicule,
  useVehiculeList,
} from '../hooks'
import { emptyVehiculeForm, type Vehicule, type VehiculeFormValues } from '../types'

interface VehiculesFilters extends Record<string, unknown> {
  est_actif: string
}

const ACTIVE_OPTIONS = [
  { value: '', label: 'Tous les statuts' },
  { value: 'true', label: 'Actifs' },
  { value: 'false', label: 'Inactifs' },
]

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

export function VehiculesPage({
  registerCreate,
}: {
  registerCreate?: (handler: () => void) => void
}) {
  const [detailId, setDetailId] = useState<string | null>(null)
  // Profils de consommation masqué de l'interface (code conservé en commentaire).
  // const { moduleVariation } = useClientPaths()
  // const showProfiles = moduleVariation('flotte').features?.profiles === true
  const { toast } = useToast()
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
  } = useListParams<VehiculesFilters>({ est_actif: 'true' })

  const [formOpen, setFormOpen] = useState(false)
  const [formKey, setFormKey] = useState(0)
  const [submitLoading, setSubmitLoading] = useState(false)
  const [editing, setEditing] = useState<{ id: string; values: VehiculeFormValues } | null>(null)
  const [deleting, setDeleting] = useState<{ id: string; label: string } | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  const { data, isLoading, isError, error, refetch } = useVehiculeList({
    search: search.trim() || undefined,
    ordering: sort,
    page,
    page_size: pageSize,
    est_actif: filters.est_actif === '' ? undefined : filters.est_actif === 'true',
  })
  const { data: typesCarburant = [] } = useTypeCarburantList()
  // Profils de consommation masqué de l'interface (code conservé en commentaire).
  // const { data: profils = [] } = useProfilList(showProfiles)
  const profils: never[] = []
  const createMutation = useCreateVehicule()
  const updateMutation = useUpdateVehicule()
  const deleteMutation = useDeleteVehicule()

  const vehicules = data?.results ?? []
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

  const openEdit = (vehicule: Vehicule) => {
    setEditing({ id: vehicule.id, values: toFormValues(vehicule) })
    setFormKey((key) => key + 1)
    setFormOpen(true)
  }

  const handleCreate = async (values: VehiculeFormValues) => {
    setSubmitLoading(true)
    try {
      await createMutation.mutateAsync(values)
      toast.success('Véhicule créé', values.immatriculation)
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

  const handleEdit = async (values: VehiculeFormValues) => {
    if (!editing) return
    setSubmitLoading(true)
    try {
      await updateMutation.mutateAsync({ id: editing.id, values })
      toast.success('Véhicule mis à jour', values.immatriculation)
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
      toast.success('Véhicule supprimé', deleting.label)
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

  const columns: ReusableTableColumn<Vehicule>[] = [
    {
      key: 'immatriculation',
      header: 'Immatriculation',
      sortable: true,
      render: (vehicule) => (
        <span className="font-mono text-xs font-semibold tracking-[0.12em]">{vehicule.immatriculation}</span>
      ),
    },
    {
      key: 'marque',
      header: 'Marque',
      sortable: true,
      className: 'hidden md:table-cell',
      render: (vehicule) => <span className="font-medium">{vehicule.marque ?? '—'}</span>,
    },
    {
      key: 'modele',
      header: 'Modèle',
      sortable: true,
      className: 'hidden md:table-cell',
      render: (vehicule) => <span className="text-xs">{vehicule.modele ?? '—'}</span>,
    },
    {
      key: 'tag_qr',
      header: 'Tag QR',
      className: 'hidden lg:table-cell',
      render: (vehicule) => <span className="font-mono text-xs">{vehicule.tag_qr ?? '—'}</span>,
    },
    {
      key: 'type_carburant_display',
      header: 'Carburant',
      className: 'hidden md:table-cell',
      render: (vehicule) => (
        <Badge variant="secondary" className="bg-primary/10 text-primary rounded-sm border-transparent">
          {vehicule.type_carburant_display || '—'}
        </Badge>
      ),
    },
    /* Profils de consommation masqué de l'interface (code conservé en commentaire).
    ...(showProfiles
      ? [
          {
            key: 'profil_display',
            header: 'Profil conso.',
            render: (vehicule: Vehicule) =>
              vehicule.profil_display || <span className="text-muted-foreground">Non attribué</span>,
          } as ReusableTableColumn<Vehicule>,
        ]
      : []),
    */
    {
      key: 'est_actif',
      header: 'Actif',
      render: (vehicule) =>
        vehicule.est_actif ? (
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
        data={vehicules}
        rowKey="id"
        searchable
        searchValue={search}
        onSearchChange={(value) => {
          setSearch(value)
          resetPage()
        }}
        searchPlaceholder="Immatriculation, marque, modèle…"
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
        errorTitle="Impossible de charger les véhicules"
        onRetry={() => void refetch()}
        emptyMessage="Aucun véhicule pour le moment. Ajoutez votre premier véhicule pour le suivre ici."
        exportFilename="Véhicules"
        exportRows={vehicules}
        exportColumns={[
          { label: "Immatriculation", value: (v) => v.immatriculation },
          { label: "Marque", value: (v) => v.marque ?? "—" },
          { label: "Modèle", value: (v) => v.modele ?? "—" },
          { label: "Tag QR", value: (v) => v.tag_qr ?? "—" },
          { label: "Carburant", value: (v) => v.type_carburant_display || "—" },
          // Profils de consommation masqué de l'interface (code conservé en commentaire).
          // { label: "Profil conso.", value: (v) => v.profil_display || "Non attribué" },
          { label: "Actif", value: (v) => (v.est_actif ? "Oui" : "Non") },
        ]}
        rowActions={[
          {
            label: 'Voir les détails',
            icon: Eye,
            onClick: (vehicule) => setDetailId(vehicule.id),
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
            onClick: (vehicule) => setDeleting({ id: vehicule.id, label: vehicule.immatriculation }),
          },
        ]}
      />

      <VehiculeFormDialog
        key={formKey}
        open={formOpen}
        editing={editing !== null}
        initial={editing?.values ?? emptyVehiculeForm}
        loading={submitLoading}
        typesCarburant={typesCarburant}
        profils={profils}
        onClose={() => setFormOpen(false)}
        onSubmit={(values) => void (editing ? handleEdit(values) : handleCreate(values))}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Supprimer le véhicule"
        description={`Voulez-vous vraiment supprimer le véhicule « ${deleting?.label ?? ''} » ? Cette action est irréversible.`}
        loading={deleteLoading}
        onConfirm={() => void handleDelete()}
        onClose={() => setDeleting(null)}
      />

      <DetailModal
        open={detailId !== null}
        onClose={() => setDetailId(null)}
        title="Détail du véhicule"
      >
        {detailId !== null ? (
          <VehiculeDetailPage
            id={detailId}
            embedded
            onClose={() => setDetailId(null)}
          />
        ) : null}
      </DetailModal>
    </div>
  )
}
