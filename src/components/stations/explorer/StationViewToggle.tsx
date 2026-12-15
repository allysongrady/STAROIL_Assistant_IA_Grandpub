// Bascule Liste / Carte des résultats sur petit écran : un seul mode visible à
// la fois (plus de carte empilée + plein écran + tiroir en parallèle).
import { useTranslation } from 'react-i18next'
import { List, MapPin } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { StationView } from './useStationsFilters'

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2'

export function StationViewToggle({
  view,
  onViewChange,
  className,
}: {
  view: StationView
  onViewChange: (view: StationView) => void
  className?: string
}) {
  const { t } = useTranslation()

  const options = [
    { value: 'list' as const, label: t('stations.listView'), Icon: List },
    { value: 'map' as const, label: t('stations.mapView'), Icon: MapPin },
  ]

  return (
    <div
      role="group"
      aria-label={t('stations.viewGroupLabel')}
      className={cn('border-border bg-card inline-flex items-center gap-1 rounded-xl border p-1 shadow-sm', className)}
    >
      {options.map(({ value, label, Icon }) => {
        const active = view === value
        return (
          <button
            key={value}
            type="button"
            onClick={() => onViewChange(value)}
            aria-pressed={active}
            className={cn(
              'inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3.5 text-sm font-semibold transition-colors',
              FOCUS_RING,
              active ? 'bg-brand text-brand-foreground shadow-sm' : 'text-muted-foreground hover:text-brand',
            )}
          >
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            {label}
          </button>
        )
      })}
    </div>
  )
}
