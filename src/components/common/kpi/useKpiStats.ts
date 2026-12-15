import { useQuery } from '@tanstack/react-query'
import { fetchKpiStats } from './sources.ts'
import type { KpiModule, KpiStatsResult, Period } from './types.ts'

export function useKpiStats<T, F>(
  module: KpiModule<T, F>,
  args: { period: Period; filters: F },
): KpiStatsResult {
  const query = useQuery({
    queryKey: ['kpi', module.key, args.period, args.filters],
    queryFn: () => fetchKpiStats(module, args),
    staleTime: 60_000,
    placeholderData: (previous) => previous,
  })
  return {
    stats: query.data?.stats ?? {},
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    partial: query.data?.partial ?? false,
    partialCount: query.data?.partialCount,
    diagnostics: query.data?.diagnostics,
  }
}
