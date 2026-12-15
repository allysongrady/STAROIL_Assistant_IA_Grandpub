// Incidents du client particulier : liste et création via modale.
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Eye, Plus, Trash2 } from 'lucide-react'
import { ReusableTable, type ReusableTableColumn } from '@/components/shared'
import { ConfirmDialog, PageHeader, StatusBadge } from '@/components/common'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import { useClientPaths } from '@/hooks'
import { IncidentFormDialog } from '../components/IncidentFormDialog'
import { getIncidentsErrorMessage } from '@/services/incidents'
import { useCustomerClaims, useDeleteCustomerClaim } from '@/services/queries'
import type { CustomerClaim } from '@/services/reclamations'
import { formatDateTime } from '@/utils'

export function CustomerIncidentsPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const routes = useClientPaths()
  const { toast } = useToast()
  const [createOpen, setCreateOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<CustomerClaim | null>(null)
  const {
    data: incidents = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useCustomerClaims()
  const deleteClaim = useDeleteCustomerClaim()

  const confirmDelete = async () => {
    if (!deleteTarget) return
    try {
      await deleteClaim.mutateAsync(deleteTarget.id)
      toast.success(t('incidents.deleted'), deleteTarget.reference)
      setDeleteTarget(null)
    } catch (cause) {
      toast.error(t('incidents.deleteError'), cause instanceof Error ? cause.message : undefined)
    }
  }

  const columns: ReusableTableColumn<CustomerClaim>[] = [
    {
      key: 'reference',
      header: t('incidents.reference'),
      render: (incident) => (
        <span className="font-mono text-xs font-semibold">{incident.reference || '—'}</span>
      ),
    },
    {
      key: 'description',
      header: t('incidents.description'),
      className: 'max-w-md whitespace-normal',
      render: (incident) => incident.description || '—',
    },
    {
      key: 'status',
      header: t('common.status'),
      render: (incident) => (incident.status ? <StatusBadge status={incident.status} /> : '—'),
    },
    {
      key: 'date',
      header: t('incidents.openedAt'),
      className: 'whitespace-nowrap text-xs tabular-nums',
      render: (incident) => (incident.date ? formatDateTime(incident.date) : '—'),
    },
  ]

  return (
    <div className="space-y-4 p-3">
      <PageHeader
        title={t('incidents.listTitle')}
        subtitle={t('incidents.listSubtitle')}
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="size-4" aria-hidden="true" />
            {t('incidents.new')}
          </Button>
        }
      />

      <ReusableTable
        columns={columns}
        data={incidents}
        rowKey="id"
        searchable={false}
        selectable={false}
        loading={isLoading}
        error={isError ? (error ?? true) : undefined}
        errorTitle={t('common.loadError')}
        errorMessage={getIncidentsErrorMessage(error)}
        onRetry={() => void refetch()}
        emptyMessage={t('incidents.empty')}
        banner={<span className="text-base font-medium">{t('incidents.myIncidents')}</span>}
        onRowClick={(incident) => navigate(`${routes.incidents ?? routes.root}/${incident.id}`)}
        rowActions={[
          {
            label: t('common.view'),
            icon: Eye,
            onClick: (incident) => navigate(`${routes.incidents ?? routes.root}/${incident.id}`),
          },
          {
            label: t('common.delete'),
            icon: Trash2,
            destructive: true,
            onClick: (incident) => setDeleteTarget(incident),
          },
        ]}
        exportLabel={t('common.export')}
        exportFilename={t('incidents.listTitle')}
        exportColumns={[
          { label: t('incidents.reference'), value: (incident) => incident.reference || '' },
          { label: t('incidents.description'), value: (incident) => incident.description || '' },
          { label: t('common.status'), value: (incident) => incident.statusLabel || incident.status || '' },
          {
            label: t('incidents.openedAt'),
            value: (incident) => (incident.date ? formatDateTime(incident.date) : ''),
          },
        ]}
      />

      <IncidentFormDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={() => void refetch()}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        title={t('common.confirmDelete')}
        description={t('incidents.deleteConfirm')}
        loading={deleteClaim.isPending}
        onConfirm={() => void confirmDelete()}
        onClose={() => !deleteClaim.isPending && setDeleteTarget(null)}
      />
    </div>
  )
}
