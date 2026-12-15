export type Period = '7d' | '30d' | '90d'
export type KpiPeriod = Period
export type KpiUnit = 'percent' | 'count' | 'currency' | 'hours' | 'days'
export type KpiVariant = 'line' | 'area' | 'segments'
export type KpiPolarity = 'higher-is-better' | 'lower-is-better'
export type DateInput = string | Date | null | undefined

export interface KpiSeriesPoint {
  date: string
  value: number
}

export interface KpiSegment {
  key: string
  label: string
  value: number
}

export interface KpiStat {
  current: number
  previous?: number
  series?: KpiSeriesPoint[]
  segments?: KpiSegment[]
  partial?: boolean
}

export type MetricWhere<T> = (record: T, at: Date) => boolean

export interface CountMetric<T> {
  kind: 'count'
  date: (record: T) => DateInput
  where?: MetricWhere<T>
}

export interface SumMetric<T> {
  kind: 'sum'
  date: (record: T) => DateInput
  value: (record: T) => number | null | undefined
  where?: MetricWhere<T>
}

export interface StockMetric<T> {
  kind: 'stock'
  start: (record: T) => DateInput
  end: (record: T) => DateInput
  where?: MetricWhere<T>
}

export interface AverageDurationMetric<T> {
  kind: 'average-duration'
  start: (record: T) => DateInput
  end: (record: T) => DateInput
  unit: 'hours' | 'days'
  where?: MetricWhere<T>
}

export type CountOrStockMetric<T> = CountMetric<T> | StockMetric<T>

export interface RatioMetric<T> {
  kind: 'ratio'
  numerator: CountOrStockMetric<T>
  denominator: CountOrStockMetric<T>
}

export interface DistributionMetric<T> {
  kind: 'distribution'
  key: (record: T) => string | null | undefined
  label: (record: T) => string
  value?: (record: T) => number | null | undefined
  order?: readonly string[]
}

export interface SnapshotMetric<T> {
  kind: 'snapshot'
  where: (record: T) => boolean
}

export type KpiMetric<T> =
  | CountMetric<T>
  | SumMetric<T>
  | StockMetric<T>
  | AverageDurationMetric<T>
  | RatioMetric<T>
  | DistributionMetric<T>
  | SnapshotMetric<T>

export interface KpiDefinition<T> {
  id: string
  metric: KpiMetric<T>
  unit: KpiUnit
  polarity?: KpiPolarity
  variant: KpiVariant
}

export interface KpiRecordPage<T> {
  records: T[]
  total: number
}

export type KpiModuleSource<T, F> =
  | {
      mode: 'local'
      fetchRecords: (args: { from: Date; to: Date; filters: F; limit: number }) => Promise<KpiRecordPage<T>>
      maxRecords?: number
    }
  | {
      mode: 'remote'
      fetchStats: (args: { period: Period; filters: F }) => Promise<Record<string, KpiStat>>
    }

export interface KpiModule<T, F> {
  key: string
  definitions: readonly KpiDefinition<T>[]
  source: KpiModuleSource<T, F>
}

export interface KpiDiagnostics {
  invalidDates: number
}

export interface KpiEngineResult {
  stats: Record<string, KpiStat>
  diagnostics: KpiDiagnostics
}

export interface KpiStatsResult {
  stats: Record<string, KpiStat>
  isLoading: boolean
  isFetching: boolean
  isError: boolean
  partial: boolean
  partialCount?: number
  diagnostics?: KpiDiagnostics
}
