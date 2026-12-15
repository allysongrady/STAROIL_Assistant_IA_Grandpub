import { defineKpiModule } from '@/components/common'
import { getReclamationStats } from '@/services/reclamations/reclamationStats'
import type { CustomerClaim } from '@/services/reclamations'

export const incidentKpis = defineKpiModule<CustomerClaim, Record<string, never>>({
  key: 'incidents',
  definitions: [
    { id: 'total', metric: { kind: 'count', date: (incident) => incident.date }, unit: 'count', variant: 'area' },
    { id: 'open', metric: { kind: 'snapshot', where: () => true }, unit: 'count', variant: 'line' },
    { id: 'inProgress', metric: { kind: 'snapshot', where: () => true }, unit: 'count', variant: 'line' },
    { id: 'overdue', metric: { kind: 'snapshot', where: () => true }, unit: 'count', polarity: 'lower-is-better', variant: 'line' },
    { id: 'resolution', metric: { kind: 'snapshot', where: () => true }, unit: 'percent', variant: 'segments' },
  ],
  source: {
    mode: 'remote',
    async fetchStats({ period }) {
      const result = await getReclamationStats(period)
      return {
        total: result.total,
        open: result.open,
        inProgress: result.inProgress,
        overdue: result.overdue,
        resolution: { ...result.resolution, segments: result.resolutionSegments },
      }
    },
  },
})
