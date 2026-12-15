// Tickets (Particulier) : liste des tickets, avec pagination
// et filtres gérés par le serveur (GET /api/v1/clients/tickets/).
import { useEffect, useState } from 'react'
import { Car, Eye, Pencil, Trash2 } from 'lucide-react'
import { ReusableTable, type ReusableTableColumn } from '@/components/shared'
import { ConfirmDialog, DetailModal } from '@/components/common'
import { Badge } from '@/components/ui/badge'
import { Select } from '@/components/ui/select'
import { useToast } from '@/components/ui/toast'
import { useListParams } from '@/hooks'
import { formatAmountWithCurrency } from '@/utils'
import { TicketFormDialog } from '../components'
import { TicketDetailPage } from './TicketDetailPage'
import {
  useAssignTicketToVehicle,
  useCreateTicket,
  useDeleteTicket,
  useTicketList,
  useUpdateTicket,
  useVehiculeList,
} from '../hooks'
import { emptyTicketForm, type Ticket, type TicketFormValues } from '../types'

interface TicketsFilters extends Record<string, unknown> {
  statut: string
}

const STATUS_OPTIONS = [
  { value: '', label: 'Tous les statuts' },
  { value: 'actif', label: 'Actifs' },
  { value: 'inactif', label: 'Inactifs' },
]

function toFormValues(ticket: Ticket): TicketFormValues {
  return {
    reference: ticket.reference,
    vehicule: ticket.vehicule,
  }
}

export function TicketsPage({
  registerCreate,
}: {
  registerCreate?: (handler: () => void) => void
}) {
  const [detailId, setDetailId] = useState<string | null>(null)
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
  } = useListParams<TicketsFilters>({ statut: '' })

  const [formOpen, setFormOpen] = useState(false)
  const [formKey, setFormKey] = useState(0)
  const [submitLoading, setSubmitLoading] = useState(false)
  const [editing, setEditing] = useState<{ id: string; values: TicketFormValues } | null>(null)
  const [deleting, setDeleting] = useState<{ id: string; label: string } | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [assigning, setAssigning] = useState<{ id: string; reference: string } | null>(null)
  const [assignLoading, setAssignLoading] = useState(false)
  const [selectedVehicule, setSelectedVehicule] = useState<string | null>(null)

  const { data, isLoading, isError, error, refetch } = useTicketList({
    search: search.trim() || undefined,
    ordering: sort,
    page,
    page_size: pageSize,
    statut: filters.statut === '' ? undefined : filters.statut,
  })
  const { data: vehiculesData } = useVehiculeList({ est_actif: true, page_size: 200 })
  const vehicules = vehiculesData?.results ?? []
  const createMutation = useCreateTicket()
  const updateMutation = useUpdateTicket()
  const deleteMutation = useDeleteTicket()
  const assignMutation = useAssignTicketToVehicle()

  const tickets = data?.results ?? []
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

  const openEdit = (ticket: Ticket) => {
    setEditing({ id: ticket.id, values: toFormValues(ticket) })
    setFormKey((key) => key + 1)
    setFormOpen(true)
  }

  const openAssign = (ticket: Ticket) => {
    setAssigning({ id: ticket.id, reference: ticket.reference })
    setSelectedVehicule(ticket.vehicule)
  }

  const handleCreate = async (values: TicketFormValues) => {
    setSubmitLoading(true)
    try {
      await createMutation.mutateAsync(values)
      toast.success('Ticket créé', values.reference)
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

  const handleEdit = async (values: TicketFormValues) => {
    if (!editing) return
    setSubmitLoading(true)
    try {
      await updateMutation.mutateAsync({ id: editing.id, values })
      toast.success('Ticket mis à jour', values.reference)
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
      toast.success('Ticket supprimé', deleting.label)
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

  const handleAssign = async () => {
    if (!assigning) return
    setAssignLoading(true)
    try {
      await assignMutation.mutateAsync({ ticketId: assigning.id, vehiculeId: selectedVehicule })
      toast.success('Ticket affecté', `Le ticket a été ${selectedVehicule ? 'affecté' : 'désaffecté'}`)
      setAssigning(null)
      setSelectedVehicule(null)
      resetPage()
    } catch (error) {
      toast.error(
        'Affectation impossible',
        error instanceof Error ? error.message : 'Une erreur inattendue est survenue.',
      )
    } finally {
      setAssignLoading(false)
    }
  }

  const columns: ReusableTableColumn<Ticket>[] = [
    {
      key: 'reference',
      header: 'Référence',
      sortable: true,
      render: (ticket) => (
        <span className="font-mono text-xs font-semibold tracking-[0.08em]">{ticket.reference}</span>
      ),
    },
    {
      key: 'vehicule_display',
      header: 'Véhicule',
      className: 'hidden md:table-cell',
      render: (ticket) =>
        ticket.vehicule_display ? (
          <Badge variant="secondary" className="bg-primary/10 text-primary rounded-sm border-transparent">
            {ticket.vehicule_display}
          </Badge>
        ) : (
          <span className="text-muted-foreground">Non affecté</span>
        ),
    },
    {
      key: 'statut',
      header: 'Statut',
      render: (ticket) => (
        <Badge variant={ticket.statut === 'actif' ? 'default' : 'secondary'} className="rounded-sm">
          {ticket.statut_display || ticket.statut}
        </Badge>
      ),
    },
    {
      key: 'solde',
      header: 'Solde',
      className: 'hidden tabular-nums md:table-cell',
      render: (ticket) => formatAmountWithCurrency(ticket.solde ?? 0, 'FCFA'),
    },
  ]

  return (
    <div className="space-y-4 p-3">
      <ReusableTable
        columns={columns}
        data={tickets}
        rowKey="id"
        searchable
        searchValue={search}
        onSearchChange={(value) => {
          setSearch(value)
          resetPage()
        }}
        searchPlaceholder="Référence…"
        selectFilters={[
          {
            key: 'statut',
            label: 'Statut',
            value: filters.statut,
            options: STATUS_OPTIONS.filter((option) => option.value !== ''),
            allValue: '',
            allLabel: 'Tous les statuts',
            onChange: (value) => {
              setFilters({ statut: value })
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
        errorTitle="Impossible de charger les tickets"
        onRetry={() => void refetch()}
        emptyMessage="Aucun ticket pour le moment. Ajoutez votre premier ticket pour le suivre ici."
        exportFilename="Tickets flotte"
        exportRows={tickets}
        exportColumns={[
          { label: "Référence", value: (ticket) => ticket.reference ?? "" },
          { label: "Véhicule", value: (ticket) => ticket.vehicule_display ?? "Non affecté" },
          { label: "Statut", value: (ticket) => ticket.statut_display || ticket.statut || "" },
          { label: "Solde", value: (ticket) => formatAmountWithCurrency(ticket.solde ?? 0, "FCFA") },
        ]}
        rowActions={[
          {
            label: 'Voir les détails',
            icon: Eye,
            onClick: (ticket) => setDetailId(ticket.id),
          },
          {
            label: 'Modifier',
            icon: Pencil,
            onClick: openEdit,
          },
          {
            label: 'Affecter un véhicule',
            icon: Car,
            onClick: openAssign,
          },
          {
            label: 'Supprimer',
            icon: Trash2,
            destructive: true,
            onClick: (ticket) => setDeleting({ id: ticket.id, label: ticket.reference }),
          },
        ]}
      />

      <TicketFormDialog
        key={formKey}
        open={formOpen}
        editing={editing !== null}
        initial={editing?.values ?? emptyTicketForm}
        loading={submitLoading}
        vehicules={vehicules}
        onClose={() => setFormOpen(false)}
        onSubmit={(values) => void (editing ? handleEdit(values) : handleCreate(values))}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Supprimer le ticket"
        description={`Voulez-vous vraiment supprimer le ticket « ${deleting?.label ?? ''} » ? Cette action est irréversible.`}
        loading={deleteLoading}
        onConfirm={() => void handleDelete()}
        onClose={() => setDeleting(null)}
      />

      <ConfirmDialog
        open={Boolean(assigning)}
        title="Affecter un véhicule"
        description={
          <div className="space-y-3">
            <p>Sélectionnez un véhicule pour le ticket « {assigning?.reference} » :</p>
            <Select
              value={selectedVehicule ?? ''}
              onChange={(e) => setSelectedVehicule(e.target.value || null)}
              className="w-full"
            >
              <option value="">— Aucun (désaffecter) —</option>
              {vehicules.map((vehicule) => (
                <option key={vehicule.id} value={vehicule.id}>
                  {vehicule.immatriculation} - {vehicule.marque} {vehicule.modele}
                </option>
              ))}
            </Select>
          </div>
        }
        loading={assignLoading}
        onConfirm={() => void handleAssign()}
        onClose={() => {
          setAssigning(null)
          setSelectedVehicule(null)
        }}
      />

      <DetailModal
        open={detailId !== null}
        onClose={() => setDetailId(null)}
        title="Détail du ticket"
      >
        {detailId !== null ? <TicketDetailPage id={detailId} embedded /> : null}
      </DetailModal>
    </div>
  )
}
