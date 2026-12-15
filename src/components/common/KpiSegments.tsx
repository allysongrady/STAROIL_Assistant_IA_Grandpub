import { useState } from 'react'
import { formatKpiValue, normalizeSegments, type KpiSegment, type KpiUnit } from './kpi.utils'

interface KpiSegmentsProps {
  segments: readonly KpiSegment[]
  unit: KpiUnit
  label: string
  toneClass: string
}

export function KpiSegments({ segments, unit, label, toneClass }: KpiSegmentsProps) {
  const normalized = normalizeSegments(segments)
  const total = normalized.reduce((sum, segment) => sum + segment.value, 0)
  const [active, setActive] = useState<number | null>(null)
  if (!segments.length) return null
  return (
    <div className={`relative mt-3 flex h-16 flex-col justify-center gap-3 ${toneClass}`} role="img" aria-label={label}>
      <div className="flex h-2.5 gap-1" aria-hidden="true">
        {normalized.map((segment, index) => (
          <div
            key={segment.key}
            className="h-full min-w-1 rounded-full bg-current transition-opacity"
            style={{ flexGrow: segment.share, opacity: [1, 0.5, 0.2][Math.min(index, 2)] }}
            onPointerEnter={() => setActive(index)}
            onPointerLeave={() => setActive(null)}
          />
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-muted-foreground" aria-hidden="true">
        {normalized.map((segment, index) => (
          <li key={segment.key} className="flex items-center gap-1">
            <span className="size-1.5 rounded-full bg-current" style={{ opacity: [1, 0.5, 0.2][Math.min(index, 2)] }} />
            {segment.label}
          </li>
        ))}
      </ul>
      {active !== null && normalized[active] && (
        <span className="absolute right-0 top-0 z-10 rounded-md border bg-popover px-2 py-1 text-xs text-popover-foreground shadow-sm">
          {normalized[active].label} · {formatKpiValue(normalized[active].value, unit)} · {total ? `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(normalized[active].share)}%` : '0%'}
        </span>
      )}
    </div>
  )
}
