import { useId, useMemo, useState } from 'react'
import { formatDate } from '@/utils/format'
import { formatKpiValue, getMonotonePath, getSeriesCoordinates, type KpiSeriesPoint, type KpiUnit, type KpiVariant } from './kpi.utils'

interface KpiSparklineProps {
  points: readonly KpiSeriesPoint[]
  variant: Exclude<KpiVariant, 'segments'>
  unit: KpiUnit
  periodLabel: string
  deltaLabel?: string
  label: string
  toneClass: string
  currencyCode?: string
  valueSuffix?: string
}

export function KpiSparkline({ points, variant, unit, periodLabel, deltaLabel, label, toneClass, currencyCode, valueSuffix = '' }: KpiSparklineProps) {
  const id = useId().replace(/:/g, '')
  const coordinates = useMemo(() => getSeriesCoordinates(points), [points])
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const chartPath = getMonotonePath(coordinates)
  const selected = activeIndex === null ? coordinates.at(-1) : coordinates[activeIndex]
  const areaPath = chartPath && coordinates.length > 1
    ? `${chartPath} L 320 64 L 0 64 Z`
    : ''
  const ariaLabel = coordinates.length > 1
    ? `${label} — ${periodLabel} : ${formatKpiValue(points[0].value, unit, currencyCode)}${valueSuffix} → ${formatKpiValue(points.at(-1)!.value, unit, currencyCode)}${valueSuffix}${deltaLabel ? `, ${deltaLabel}` : ''}`
    : label

  if (points.length < 2) return null

  return (
    <div className={`relative mt-3 h-12 w-full overflow-visible ${toneClass}`} role="img" aria-label={ariaLabel}>
      <svg
        viewBox="0 0 320 64"
        preserveAspectRatio="none"
        className="h-full w-full overflow-visible rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        onPointerMove={(event) => {
          const bounds = event.currentTarget.getBoundingClientRect()
          const x = ((event.clientX - bounds.left) / bounds.width) * 320
          const index = coordinates.reduce((nearest, point, currentIndex) =>
            Math.abs(point.x - x) < Math.abs(coordinates[nearest].x - x) ? currentIndex : nearest, 0)
          setActiveIndex(index)
        }}
        onPointerLeave={() => setActiveIndex(null)}
        onFocus={() => setActiveIndex(coordinates.length - 1)}
        onBlur={() => setActiveIndex(null)}
        tabIndex={0}
      >
        <defs>
          <linearGradient id={`kpi-fill-${id}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.25" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`kpi-halo-${id}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.12" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        {variant === 'area' && <path d={areaPath} fill={`url(#kpi-fill-${id})`} />}
        {variant === 'line' && selected && <rect x={Math.max(0, selected.x - 10)} y="0" width="20" height="64" fill={`url(#kpi-halo-${id})`} />}
        <path d={chartPath} fill="none" stroke="currentColor" strokeWidth="1.25" vectorEffect="non-scaling-stroke" className="[stroke-dasharray:500] motion-safe:animate-[kpi-draw_600ms_ease-out]" />
        {variant === 'area' && coordinates.map((point) => <circle key={point.date} cx={point.x} cy={point.y} r="2" fill="currentColor" />)}
        {selected && <circle cx={selected.x} cy={selected.y} r="3.5" fill="var(--card)" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />}
      </svg>
      {selected && activeIndex !== null && (
        <span className="pointer-events-none absolute right-0 top-0 z-10 rounded-md border bg-popover px-2 py-1 text-xs text-popover-foreground shadow-sm">
          {formatDate(selected.date)} · {formatKpiValue(selected.value, unit, currencyCode)}{valueSuffix}
        </span>
      )}
    </div>
  )
}
