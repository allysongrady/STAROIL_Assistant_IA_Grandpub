import { computeKpiStats } from './engine.ts'
import { getPeriodWindows } from './periods.ts'
import type { KpiModule, KpiStat, Period } from './types.ts'

export async function fetchKpiStats<T, F>(
  module: KpiModule<T, F>,
  args: { period: Period; filters: F; now?: Date },
): Promise<{ stats: Record<string, KpiStat>; partial: boolean; partialCount?: number; diagnostics: { invalidDates: number } }> {
  if (module.source.mode === 'remote') {
    const stats = await module.source.fetchStats({ period: args.period, filters: args.filters })
    return {
      stats,
      partial: Object.values(stats).some((stat) => stat.partial === true),
      diagnostics: { invalidDates: 0 },
    }
  }

  const windows = getPeriodWindows(args.period, args.now)
  const maxRecords = module.source.maxRecords ?? 2_000
  const page = await module.source.fetchRecords({
    from: windows.previous.from,
    to: windows.current.to,
    filters: args.filters,
    limit: maxRecords,
  })
  const partial = page.total > page.records.length
  const result = computeKpiStats(page.records, module.definitions, args.period, args.now)
  if (partial) {
    for (const stat of Object.values(result.stats)) stat.partial = true
  }
  return { ...result, partial, ...(partial ? { partialCount: page.records.length } : {}) }
}

export function defineKpiModule<T, F>(module: KpiModule<T, F>): KpiModule<T, F> {
  return module
}
