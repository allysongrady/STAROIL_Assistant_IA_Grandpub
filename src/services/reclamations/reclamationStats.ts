import { apiClient } from '@/lib'
import type { KpiPeriod, KpiSegment, KpiSeriesPoint, KpiStat } from '@/components/common/kpi.utils'
import { RECLAMATIONS_PATH } from './reclamationsConfig'

export interface ReclamationStats {
  total: KpiStat
  open: KpiStat
  inProgress: KpiStat
  overdue: KpiStat
  resolution: KpiStat
  resolutionSegments: KpiSegment[]
}

interface RawKpiStat {
  current: number
  previous: number
  series?: KpiSeriesPoint[] | null
}

interface RawReclamationStats {
  total: RawKpiStat
  open: RawKpiStat
  in_progress: RawKpiStat
  overdue: RawKpiStat
  resolution: RawKpiStat
  resolution_segments: KpiSegment[]
}

function adaptStat(stat: RawKpiStat): KpiStat {
  return {
    current: stat.current,
    previous: stat.previous,
    series: Array.isArray(stat.series) ? stat.series : [],
  }
}

export async function getReclamationStats(period: KpiPeriod): Promise<ReclamationStats> {
  const { data } = await apiClient.get<RawReclamationStats>(`${RECLAMATIONS_PATH}stats/`, {
    params: { period },
  })
  return {
    total: adaptStat(data.total),
    open: adaptStat(data.open),
    inProgress: adaptStat(data.in_progress),
    overdue: adaptStat(data.overdue),
    resolution: adaptStat(data.resolution),
    resolutionSegments: Array.isArray(data.resolution_segments) ? data.resolution_segments : [],
  }
}
