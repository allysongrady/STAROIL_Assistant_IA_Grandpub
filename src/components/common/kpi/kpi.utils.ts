import { formatAmountWithCurrency } from '../../../utils/format.ts'
import type { KpiPolarity, KpiSegment, KpiSeriesPoint, KpiUnit } from './types.ts'

export type { KpiPeriod, KpiUnit, KpiVariant, KpiPolarity, KpiSeriesPoint, KpiStat, KpiSegment } from './types.ts'

export interface KpiDelta {
  value: number | null
  display: string
  trend: 'up' | 'down' | 'stable' | 'none'
  favorable: boolean | null
}

export function computeDelta(current: number, previous: number, unit: KpiUnit, polarity: KpiPolarity = 'higher-is-better'): KpiDelta {
  if (previous === 0 || !Number.isFinite(current) || !Number.isFinite(previous)) {
    return { value: null, display: '—', trend: 'none', favorable: null }
  }
  const value = unit === 'percent' ? current - previous : ((current - previous) / previous) * 100
  const trend = Math.abs(value) < 0.05 ? 'stable' : value > 0 ? 'up' : 'down'
  const favorable = trend === 'stable' ? null : (trend === 'up') === (polarity === 'higher-is-better')
  const formatted = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(Math.abs(value))
  return { value, display: `${value < 0 ? '−' : '+'}${formatted}${unit === 'percent' ? ' pt' : '%'}`, trend, favorable }
}

export function formatKpiValue(value: number, unit: KpiUnit, currencyCode = 'BIF'): string {
  if (unit === 'percent') return `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(value)}%`
  if (unit === 'currency') return formatAmountWithCurrency(value, currencyCode)
  const formatted = new Intl.NumberFormat('fr-FR', {
    notation: Math.abs(value) > 100_000 ? 'compact' : 'standard',
    maximumFractionDigits: Math.abs(value) > 100_000 ? 1 : 0,
  }).format(value)
  return unit === 'hours' ? `${formatted} h` : unit === 'days' ? `${formatted} j` : formatted
}

export function normalizeSegments(segments: readonly KpiSegment[]) {
  const total = segments.reduce((sum, item) => sum + Math.max(0, item.value), 0)
  return segments.map((item) => ({ ...item, value: Math.max(0, item.value), share: total === 0 ? 0 : (Math.max(0, item.value) / total) * 100 }))
}

export function getSeriesCoordinates(points: readonly KpiSeriesPoint[], width = 320, height = 64) {
  if (points.length < 2) return []
  const values = points.map((point) => point.value)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const range = max - min
  const pad = range === 0 ? 0 : range * 0.12
  const low = min - pad
  const high = max + pad
  return points.map((point, index) => ({
    ...point,
    x: (index / (points.length - 1)) * width,
    y: range === 0 ? height / 2 : 8 + (1 - (point.value - low) / (high - low)) * (height - 16),
  }))
}

export function getMonotonePath(points: readonly { x: number; y: number }[]): string {
  if (points.length < 2) return ''
  const slopes = points.slice(0, -1).map((point, index) => (points[index + 1].y - point.y) / (points[index + 1].x - point.x))
  const tangents = points.map((_, index) => {
    if (index === 0) return slopes[0]
    if (index === points.length - 1) return slopes[slopes.length - 1]
    const before = slopes[index - 1]
    const after = slopes[index]
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after)
  })
  slopes.forEach((slope, index) => {
    if (slope === 0) {
      tangents[index] = 0
      tangents[index + 1] = 0
      return
    }
    const alpha = tangents[index] / slope
    const beta = tangents[index + 1] / slope
    const magnitude = alpha * alpha + beta * beta
    if (magnitude > 9) {
      const scale = 3 / Math.sqrt(magnitude)
      tangents[index] = scale * alpha * slope
      tangents[index + 1] = scale * beta * slope
    }
  })
  let path = `M ${points[0].x} ${points[0].y}`
  points.slice(0, -1).forEach((point, index) => {
    const next = points[index + 1]
    const distance = next.x - point.x
    path += ` C ${point.x + distance / 3} ${point.y + (tangents[index] * distance) / 3}, ${next.x - distance / 3} ${next.y - (tangents[index + 1] * distance) / 3}, ${next.x} ${next.y}`
  })
  return path
}
