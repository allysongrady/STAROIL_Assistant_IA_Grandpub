import { useEffect, useId, useState, type KeyboardEvent, type ReactNode } from 'react'
import { ArrowDownRight, ArrowUpRight, Info, Minus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ActionMenu, type ActionMenuItem } from '@/components/common/ActionMenu'
import { KpiSegments } from '@/components/common/KpiSegments'
import { KpiSparkline } from '@/components/common/KpiSparkline'
import { computeDelta, formatKpiValue, normalizeSegments, type KpiPolarity, type KpiSegment, type KpiStat, type KpiUnit, type KpiVariant } from '@/components/common/kpi.utils'
import { cn } from '@/lib/utils'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

export const KPI_TONES = {
  brand: { color: 'text-brand', icon: 'bg-brand/10 text-brand' },
  action: { color: 'text-secondary', icon: 'bg-secondary/10 text-secondary' },
  magenta: { color: 'text-chart-3', icon: 'bg-chart-3/10 text-chart-3' },
  warning: { color: 'text-secondary', icon: 'bg-secondary/10 text-secondary' },
  secondary: { color: 'text-secondary', icon: 'bg-secondary/10 text-secondary' },
  tertiary: { color: 'text-chart-3', icon: 'bg-chart-3/10 text-chart-3' },
  navy: { color: 'text-navy', icon: 'bg-navy/10 text-navy' },
  muted: { color: 'text-muted-foreground', icon: 'bg-muted text-muted-foreground' },
} as const

export type KpiTone = keyof typeof KPI_TONES

interface KpiCardProps {
  label: string
  value: string | number
  /** Optional custom rendering for values that need multiple rows or units. */
  valueDisplay?: ReactNode
  subtitle?: string
  hint?: string
  icon?: ReactNode
  tone?: KpiTone
  className?: string
  skeleton?: boolean
  category?: string
  stat?: KpiStat
  series?: KpiStat['series']
  unit?: KpiUnit
  currencyCode?: string
  valueSuffix?: string
  variant?: KpiVariant
  polarity?: KpiPolarity
  segments?: readonly KpiSegment[]
  actions?: ActionMenuItem[]
  onSelect?: () => void
  selected?: boolean
  periodLabel?: string
  partialCount?: number
}

export function KpiCard({
  label, value, valueDisplay, subtitle, hint, icon, tone = 'brand', className, skeleton = false,
  category, stat, series, unit = 'count', currencyCode = 'BIF', valueSuffix,
  variant = 'line', polarity = 'higher-is-better',
  segments, actions, onSelect, selected = false, periodLabel = '', partialCount,
}: KpiCardProps) {
  const { t } = useTranslation()
  const labelId = useId()
  const [animatedValue, setAnimatedValue] = useState<number | null>(null)
  const description = subtitle ?? hint
  const toneClasses = KPI_TONES[tone]
  const delta = stat?.previous !== undefined ? computeDelta(stat.current, stat.previous, unit, polarity) : null
  const resolvedSegments = segments ?? stat?.segments
  const normalizedSegments = resolvedSegments ? normalizeSegments(resolvedSegments) : []
  useEffect(() => {
    if (!stat) {
      setAnimatedValue(null)
      return
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setAnimatedValue(stat.current)
      return
    }
    const target = stat.current
    const start = performance.now()
    let frame = 0
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / 600)
      setAnimatedValue(target * (1 - (1 - progress) ** 3))
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [stat?.current])
  const counterValue = animatedValue ?? stat?.current
  const formattedValue = variant === 'segments' && normalizedSegments.length
    ? formatKpiValue(normalizedSegments[0].share, 'percent')
    : counterValue !== undefined ? `${formatKpiValue(counterValue, unit, currencyCode)}${valueSuffix ?? ''}` : value
  const deltaIcon = delta?.trend === 'up'
    ? <ArrowUpRight className="size-3.5" aria-hidden="true" />
    : delta?.trend === 'down'
      ? <ArrowDownRight className="size-3.5" aria-hidden="true" />
      : delta?.trend === 'stable'
        ? <Minus className="size-3.5" aria-hidden="true" />
        : null
  const deltaText = delta?.trend === 'none' ? t('kpi.noPrevious') : delta?.display
  const deltaAria = delta?.trend === 'none'
    ? t('kpi.noPreviousAria')
    : delta?.trend === 'stable'
      ? t('kpi.stableAria')
      : t(delta?.trend === 'up' ? 'kpi.increaseAria' : 'kpi.decreaseAria', { value: delta?.display })

  const onCardKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!onSelect || (event.key !== 'Enter' && event.key !== ' ')) return
    event.preventDefault()
    onSelect()
  }

  return (
    <Card
      role="group"
      aria-labelledby={labelId}
      aria-describedby={description ? `${labelId}-description` : undefined}
      tabIndex={onSelect ? 0 : undefined}
      onClick={onSelect}
      onKeyDown={onCardKeyDown}
      className={cn(
        'h-full min-h-[150px] rounded-2xl border border-border/70 bg-card py-4 shadow-sm transition-shadow duration-200',
        onSelect && 'cursor-pointer hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
        selected && 'ring-2 ring-primary ring-offset-2 ring-offset-background',
        className,
      )}
    >
      <CardContent className="flex h-full flex-col gap-0 px-4 py-0 sm:px-5">
        {skeleton ? (
          <div className="flex h-full flex-col gap-4" aria-label={t('common.loading')}>
            <div className="flex items-center gap-2">
              <Skeleton className="size-9 rounded-full" />
              <div className="flex-1 space-y-2"><Skeleton className="h-3 w-1/3" /><Skeleton className="h-4 w-2/3" /></div>
            </div>
            <Skeleton className="h-8 w-1/2" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : (
          <>
            <div className="flex min-w-0 items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-lg [&>svg]:size-[18px] [&>svg]:stroke-[1.5]', toneClasses.icon)} aria-hidden="true">{icon}</span>
                <div className="min-w-0">
                  {category && <p className="truncate text-xs text-muted-foreground">{category}</p>}
                  <p id={labelId} title={description} className="truncate text-sm font-medium">{label}</p>
                  {description && <span id={`${labelId}-description`} className="sr-only">{description}</span>}
                </div>
              </div>
              {actions?.length ? <div onClick={(event) => event.stopPropagation()}><ActionMenu label={t('kpi.actionsLabel', { label })} items={actions} /></div> : null}
              {stat?.partial && <span className="text-muted-foreground" title={t('kpi.partialData', { count: partialCount ?? 0 })} aria-label={t('kpi.partialData', { count: partialCount ?? 0 })}><Info className="size-4" aria-hidden="true" /></span>}
            </div>
            <div className="mt-4 flex items-baseline gap-2">
              {valueDisplay != null ? (
                <div className="max-h-24 min-w-0 flex-1 overflow-y-auto text-base font-medium leading-snug tabular-nums">
                  {valueDisplay}
                </div>
              ) : (
                <p className="truncate text-[1.75rem] font-medium leading-none tracking-tight tabular-nums sm:text-[2rem]">{formattedValue}</p>
              )}
              {delta && <span aria-label={deltaAria} className={cn('inline-flex shrink-0 items-center gap-0.5 text-xs font-medium tabular-nums', delta.trend === 'stable' || delta.trend === 'none' ? 'text-muted-foreground' : delta.favorable ? toneClasses.color : 'text-destructive')}>
                {deltaIcon}{deltaText}
              </span>}
            </div>
            <div className="mt-auto">
              {(stat?.series?.length || series?.length) && variant !== 'segments' && <KpiSparkline points={stat?.series?.length ? stat.series : series ?? []} variant={variant} unit={unit} periodLabel={periodLabel} deltaLabel={delta?.display} label={label} toneClass={toneClasses.color} currencyCode={currencyCode} valueSuffix={valueSuffix} />}
              {variant === 'segments' && resolvedSegments && <KpiSegments segments={resolvedSegments} unit={unit} label={label} toneClass={toneClasses.color} />}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
