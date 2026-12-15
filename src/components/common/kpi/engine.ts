import { getPeriodWindows, isInWindow, type DateWindow } from './periods.ts'
import type {
  AverageDurationMetric,
  CountMetric,
  CountOrStockMetric,
  DateInput,
  DistributionMetric,
  KpiDefinition,
  KpiDiagnostics,
  KpiEngineResult,
  KpiMetric,
  KpiSeriesPoint,
  KpiStat,
  Period,
  SnapshotMetric,
  StockMetric,
  SumMetric,
} from './types.ts'

const DAY_MS = 86_400_000

function parseDate(input: DateInput, diagnostics: KpiDiagnostics, optional = false): Date | null {
  if (input == null || input === '') {
    if (!optional) diagnostics.invalidDates += 1
    return null
  }
  const result = input instanceof Date ? new Date(input) : new Date(input)
  if (Number.isNaN(result.getTime())) {
    diagnostics.invalidDates += 1
    return null
  }
  return result
}

function countInWindow<T>(records: readonly T[], metric: CountMetric<T>, window: DateWindow, diagnostics: KpiDiagnostics): number {
  let total = 0
  for (const record of records) {
    const date = parseDate(metric.date(record), diagnostics)
    if (date && isInWindow(date, window) && (metric.where?.(record, date) ?? true)) total += 1
  }
  return total
}

function sumInWindow<T>(records: readonly T[], metric: SumMetric<T>, window: DateWindow, diagnostics: KpiDiagnostics): number {
  let total = 0
  for (const record of records) {
    const date = parseDate(metric.date(record), diagnostics)
    if (!date || !isInWindow(date, window) || !(metric.where?.(record, date) ?? true)) continue
    const value = metric.value(record)
    if (value != null && Number.isFinite(value)) total += value
  }
  return total
}

interface StockRecord<T> {
  record: T
  start: Date
  end: Date | null
}

function stockRecords<T>(records: readonly T[], metric: StockMetric<T>, diagnostics: KpiDiagnostics): StockRecord<T>[] {
  const parsed: StockRecord<T>[] = []
  for (const record of records) {
    const start = parseDate(metric.start(record), diagnostics)
    const endValue = metric.end(record)
    const end = parseDate(endValue, diagnostics, endValue == null || endValue === '')
    if (start && (end || endValue == null || endValue === '')) parsed.push({ record, start, end })
  }
  return parsed
}

function countStockAt<T>(items: readonly StockRecord<T>[], metric: StockMetric<T>, at: Date): number {
  return items.filter(({ record, start, end }) =>
    start <= at && (end === null || end > at) && (metric.where?.(record, at) ?? true),
  ).length
}

function evaluateCount<T>(records: readonly T[], metric: CountMetric<T>, period: Period, now: Date, diagnostics: KpiDiagnostics): KpiStat {
  const windows = getPeriodWindows(period, now)
  return {
    current: countInWindow(records, metric, windows.current, diagnostics),
    previous: countInWindow(records, metric, windows.previous, diagnostics),
    series: windows.buckets.map((bucket) => ({ date: bucket.date, value: countInWindow(records, metric, bucket, diagnostics) })),
  }
}

function evaluateSum<T>(records: readonly T[], metric: SumMetric<T>, period: Period, now: Date, diagnostics: KpiDiagnostics): KpiStat {
  const windows = getPeriodWindows(period, now)
  return {
    current: sumInWindow(records, metric, windows.current, diagnostics),
    previous: sumInWindow(records, metric, windows.previous, diagnostics),
    series: windows.buckets.map((bucket) => ({ date: bucket.date, value: sumInWindow(records, metric, bucket, diagnostics) })),
  }
}

function evaluateStock<T>(records: readonly T[], metric: StockMetric<T>, period: Period, now: Date, diagnostics: KpiDiagnostics): KpiStat {
  const windows = getPeriodWindows(period, now)
  const items = stockRecords(records, metric, diagnostics)
  return {
    current: countStockAt(items, metric, now),
    previous: countStockAt(items, metric, windows.current.from),
    series: windows.buckets.map((bucket) => ({ date: bucket.date, value: countStockAt(items, metric, bucket.to) })),
  }
}

function durationValue(start: Date, end: Date, unit: 'hours' | 'days'): number {
  return (end.getTime() - start.getTime()) / (unit === 'hours' ? 3_600_000 : DAY_MS)
}

function evaluateAverageDuration<T>(records: readonly T[], metric: AverageDurationMetric<T>, period: Period, now: Date, diagnostics: KpiDiagnostics): KpiStat {
  const windows = getPeriodWindows(period, now)
  const completed: Array<{ end: Date; duration: number }> = []
  for (const record of records) {
    const start = parseDate(metric.start(record), diagnostics)
    const end = parseDate(metric.end(record), diagnostics)
    if (!start || !end || end < start || !(metric.where?.(record, end) ?? true)) continue
    completed.push({ end, duration: durationValue(start, end, metric.unit) })
  }
  const average = (from: Date, to: Date) => {
    const values = completed.filter((item) => isInWindow(item.end, { from, to }))
    return values.length ? values.reduce((sum, item) => sum + item.duration, 0) / values.length : null
  }
  const current = average(windows.current.from, windows.current.to)
  const previous = average(windows.previous.from, windows.previous.to)
  let cumulative: Array<{ end: Date; duration: number }> = []
  const series: KpiSeriesPoint[] = []
  for (const bucket of windows.buckets) {
    const inBucket = completed.filter((item) => isInWindow(item.end, bucket))
    if (!inBucket.length) continue
    cumulative = [...cumulative, ...inBucket]
    series.push({
      date: bucket.date,
      value: cumulative.reduce((sum, item) => sum + item.duration, 0) / cumulative.length,
    })
  }
  return {
    current: current ?? 0,
    ...(previous === null ? {} : { previous }),
    ...(series.length ? { series } : {}),
  }
}

function metricValueAt<T>(records: readonly T[], metric: CountOrStockMetric<T>, periodWindow: DateWindow, at: Date, diagnostics: KpiDiagnostics): number {
  if (metric.kind === 'count') return countInWindow(records, metric, { from: periodWindow.from, to: at }, diagnostics)
  return countStockAt(stockRecords(records, metric, diagnostics), metric, at)
}

function evaluateRatio<T>(records: readonly T[], numerator: CountOrStockMetric<T>, denominator: CountOrStockMetric<T>, period: Period, now: Date, diagnostics: KpiDiagnostics): KpiStat {
  const windows = getPeriodWindows(period, now)
  const ratio = (window: DateWindow) => {
    const top = metricValueAt(records, numerator, window, window.to, diagnostics)
    const bottom = metricValueAt(records, denominator, window, window.to, diagnostics)
    return bottom === 0 ? 0 : (top / bottom) * 100
  }
  const current = ratio(windows.current)
  const previous = ratio(windows.previous)
  return {
    current,
    previous,
    series: windows.buckets.map((bucket) => ({ date: bucket.date, value: ratio({ from: windows.current.from, to: bucket.to }) })),
  }
}

function evaluateDistribution<T>(records: readonly T[], metric: DistributionMetric<T>): KpiStat {
  const groups = new Map<string, { label: string; value: number }>()
  for (const record of records) {
    const key = metric.key(record)
    if (!key) continue
    const value = metric.value?.(record) ?? 1
    if (!Number.isFinite(value)) continue
    const group = groups.get(key) ?? { label: metric.label(record), value: 0 }
    group.value += value
    groups.set(key, group)
  }
  const keys = metric.order ?? [...groups.keys()]
  const segments = keys.flatMap((key) => {
    const item = groups.get(key)
    return item ? [{ key, label: item.label, value: item.value }] : []
  })
  for (const [key, item] of groups) {
    if (!keys.includes(key)) segments.push({ key, ...item })
  }
  return { current: segments.reduce((total, segment) => total + segment.value, 0), segments }
}

function evaluateSnapshot<T>(records: readonly T[], metric: SnapshotMetric<T>): KpiStat {
  return { current: records.filter(metric.where).length }
}

function evaluateMetric<T>(records: readonly T[], metric: KpiMetric<T>, period: Period, now: Date, diagnostics: KpiDiagnostics): KpiStat {
  switch (metric.kind) {
    case 'count': return evaluateCount(records, metric, period, now, diagnostics)
    case 'sum': return evaluateSum(records, metric, period, now, diagnostics)
    case 'stock': return evaluateStock(records, metric, period, now, diagnostics)
    case 'average-duration': return evaluateAverageDuration(records, metric, period, now, diagnostics)
    case 'ratio': return evaluateRatio(records, metric.numerator, metric.denominator, period, now, diagnostics)
    case 'distribution': return evaluateDistribution(records, metric)
    case 'snapshot': return evaluateSnapshot(records, metric)
  }
}

export function computeKpiStats<T>(
  records: readonly T[],
  definitions: readonly KpiDefinition<T>[],
  period: Period,
  now = new Date(),
): KpiEngineResult {
  const diagnostics: KpiDiagnostics = { invalidDates: 0 }
  const stats: Record<string, KpiStat> = {}
  for (const definition of definitions) {
    stats[definition.id] = evaluateMetric(records, definition.metric, period, now, diagnostics)
  }
  return { stats, diagnostics }
}
