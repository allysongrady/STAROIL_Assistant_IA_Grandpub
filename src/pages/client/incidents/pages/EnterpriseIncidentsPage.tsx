// Incidents des espaces entreprise : liste et création via modale.
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Activity, AlertTriangle, BadgeCheck, Clock3, Eye, Plus, TicketCheck, Trash2 } from 'lucide-react'
import { ReusableTable, type ReusableTableColumn } from '@/components/shared'
import { ConfirmDialog, KpiCard, KpiGrid, PageHeader, StatusBadge, useKpiStats } from '@/components/common'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import { useClientPaths } from '@/hooks'
import { IncidentFormDialog } from '../components/IncidentFormDialog'
import { incidentTypeKey } from '../typeLabel'
import { getIncidentsErrorMessage } from '@/services/incidents'
import { useCustomerClaims, useDeleteCustomerClaim } from '@/services/queries'
import type { CustomerClaim } from '@/services/reclamations'
import { formatDate } from '@/utils'
import type { KpiPeriod } from '@/components/common/kpi.utils'
import { incidentKpis } from '../kpi'

export function EnterpriseIncidentsPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const routes = useClientPaths()
  const { toast } = useToast()
  const [createOpen, setCreateOpen] = useState(false)
  const [period, setPeriod] = useState<KpiPeriod>('30d')
  const [displayedPeriod, setDisplayedPeriod] = useState<KpiPeriod>('30d')
  const [deleteTarget, setDeleteTarget] = useState<CustomerClaim | null>(null)
  const { data: incidents, isLoading, isError, error, refetch } = useCustomerClaims()
  const statsQuery = useKpiStats(incidentKpis, { period, filters: {} })
  useEffect(() => {
    if (!statsQuery.isFetching) setDisplayedPeriod(period)
  }, [period, statsQuery.isFetching])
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

  const typeLabel = (type?: string | null) => {
    const key = incidentTypeKey(type)
    return key ? t(`incidents.types.${key}`, { defaultValue: key }) : '—'
  }

  const columns: ReusableTableColumn<CustomerClaim>[] = [
    {
      key: 'reference',
      header: t('incidents.reference'),
      render: (incident) => (
        <span className="font-mono text-sm font-semibold">{incident.reference || '—'}</span>
      ),
    },
    {
      key: 'type',
      header: t('incidents.type'),
      render: (incident) => (
        <Badge variant="secondary" className="rounded-sm">
          {typeLabel(incident.type)}
        </Badge>
      ),
    },
    {
      key: 'description',
      header: t('incidents.description'),
      className: 'max-w-sm whitespace-normal truncate',
      render: (incident) => incident.description || '—',
    },
    {
      key: 'status',
      header: t('common.status'),
      render: (incident) => <StatusBadge status={incident.status} />,
    },
    {
      key: 'date',
      header: t('incidents.openedAt'),
      className: 'text-right text-xs whitespace-nowrap tabular-nums',
      render: (incident) => formatDate(incident.date),
    },
  ]

  const periodLabel = t(`kpi.periods.${displayedPeriod}`)
  const stats = statsQuery.stats

  return (
    <div className="space-y-6">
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

      <div className="flex justify-end">
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <span>{t('kpi.periodLabel')}</span>
          <select
            value={period}
            onChange={(event) => setPeriod(event.target.value as KpiPeriod)}
            className="h-9 rounded-md border bg-card px-3 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary"
            aria-label={t('kpi.periodLabel')}
          >
            <option value="7d">{t('kpi.periods.7d')}</option>
            <option value="30d">{t('kpi.periods.30d')}</option>
            <option value="90d">{t('kpi.periods.90d')}</option>
          </select>
        </label>
      </div>

      {(Object.keys(stats).length > 0 || statsQuery.isLoading) && (
        <KpiGrid>
          <KpiCard label={t('incidents.stats.total')} category={t('incidents.stats.category')} value="—" stat={stats.total} unit="count" variant="area" icon={<Activity />} tone="brand" periodLabel={periodLabel} skeleton={statsQuery.isLoading} partialCount={statsQuery.partialCount} />
          <KpiCard label={t('incidents.stats.open')} category={t('incidents.stats.category')} value="—" stat={stats.open} unit="count" variant="line" icon={<TicketCheck />} tone="action" periodLabel={periodLabel} skeleton={statsQuery.isLoading} partialCount={statsQuery.partialCount} />
          <KpiCard label={t('incidents.stats.inProgress')} category={t('incidents.stats.category')} value="—" stat={stats.inProgress} unit="count" variant="line" icon={<Clock3 />} tone="magenta" periodLabel={periodLabel} skeleton={statsQuery.isLoading} partialCount={statsQuery.partialCount} />
          <KpiCard label={t('incidents.stats.overdue')} category={t('incidents.stats.category')} value="—" stat={stats.overdue} unit="count" variant="line" polarity="lower-is-better" icon={<AlertTriangle />} tone="warning" periodLabel={periodLabel} skeleton={statsQuery.isLoading} partialCount={statsQuery.partialCount} />
          <KpiCard
            label={t('incidents.stats.resolution')}
            category={t('incidents.stats.category')}
            value="—"
            stat={stats.resolution}
            unit="percent"
            variant="segments"
            segments={stats.resolution?.segments?.map((segment) => ({
              ...segment,
              label: t(`incidents.stats.segments.${segment.key}`, { defaultValue: segment.label }),
            }))}
            icon={<BadgeCheck />}
            tone="brand"
            periodLabel={periodLabel}
            skeleton={statsQuery.isLoading}
            partialCount={statsQuery.partialCount}
          />
        </KpiGrid>
      )}

      <ReusableTable
        columns={columns}
        data={incidents ?? []}
        rowKey="id"
        searchable={false}
        selectable={false}
        loading={isLoading}
        error={isError ? (error ?? true) : undefined}
        errorTitle={t('common.loadError')}
        errorMessage={getIncidentsErrorMessage(error)}
        onRetry={() => void refetch()}
        emptyMessage={t('incidents.empty')}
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
          {
            label: t('incidents.type'),
            value: (incident) =>
              incident.type ? typeLabel(incident.type) : '',
          },
          {
            label: t('incidents.description', { defaultValue: 'Description' }),
            value: (incident) => incident.description || '',
          },
          { label: t('common.status'), value: (incident) => incident.statusLabel || incident.status || '' },
          {
            label: t('incidents.openedAt'),
            value: (incident) => (incident.date ? formatDate(incident.date) : ''),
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
