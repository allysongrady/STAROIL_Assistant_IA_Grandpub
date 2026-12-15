// Stations du particulier : carte (repères Fuel) + table.
// Données : GET /api/v1/reseau/stations/ via useReseauStations.
// Colonnes = attributs réels de la base : nom, code, téléphone, email,
// actif, mode dégradé. Marqueurs uniformes (aucun statut d'ouverture en base).
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Mail, MapPin, Phone } from 'lucide-react'
import { ReusableTable, type ReusableTableColumn } from '@/components/shared'
import { StationMap } from '@/components/common'
import { Badge } from '@/components/ui/badge'
import { useReseauStations } from '@/services/queries'
import { cn } from '@/lib/utils'

type Station = NonNullable<ReturnType<typeof useReseauStations>['data']>[number]

export function StationsListPage() {
  const { t } = useTranslation()
  const { data: stations, isLoading, isError, refetch } = useReseauStations()
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined)
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all')
  const [modeFilter, setModeFilter] = useState<'all' | 'normal' | 'degraded'>('all')

  const filtered = useMemo(() => {
    return [...(stations ?? [])]
      .filter((station) => {
        if (statusFilter === 'active' && station.isActive === false) return false
        if (statusFilter === 'inactive' && station.isActive !== false) return false
        if (modeFilter === 'normal' && station.degradedMode === true) return false
        if (modeFilter === 'degraded' && station.degradedMode !== true) return false
        return true
      })
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [stations, statusFilter, modeFilter])

  const columns: ReusableTableColumn<Station>[] = [
    {
      key: 'name',
      header: t('stations.colStation'),
      render: (station) => {
        const selected = station.id === selectedId
        return (
          <span className="flex items-center gap-2.5">
            <MapPin
              className={cn('size-4 shrink-0', selected ? 'text-brand' : 'text-muted-foreground')}
              aria-hidden="true"
            />
            <span className="min-w-0">
              <span className={cn('block truncate text-sm font-semibold', selected && 'text-brand')}>
                {station.name}
              </span>
              <span className="text-muted-foreground block truncate font-mono text-xs">
                {station.code ?? '—'}
              </span>
            </span>
          </span>
        )
      },
    },
    {
      key: 'phone',
      header: t('stations.colPhone'),
      render: (station) =>
        station.phone ? (
          <a
            href={`tel:${station.phone.replace(/[\s_]+/g, '')}`}
            onClick={(event) => event.stopPropagation()}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-md underline decoration-brand/30 underline-offset-4 hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <Phone className="size-3.5 text-muted-foreground" aria-hidden="true" />
            {station.phone}
          </a>
        ) : (
          <span aria-hidden="true" className="text-muted-foreground/50">–</span>
        ),
    },
    {
      key: 'email',
      header: t('stations.colEmail'),
      className: 'max-w-56',
      render: (station) =>
        station.email ? (
          <a
            href={`mailto:${station.email}`}
            onClick={(event) => event.stopPropagation()}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-md underline decoration-brand/30 underline-offset-4 hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <Mail className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span className="truncate">{station.email}</span>
          </a>
        ) : (
          <span aria-hidden="true" className="text-muted-foreground/50">–</span>
        ),
    },
    {
      key: 'status',
      header: t('stations.colStatus'),
      render: (station) => (
        <span className="flex flex-wrap items-center gap-1.5">
          {station.isActive !== undefined && (
            <Badge
              className={cn(
                'border-transparent',
                station.isActive
                  ? 'bg-green-700 text-white dark:bg-green-500 dark:text-green-950'
                  : 'bg-slate-200 text-slate-800 dark:bg-white/10 dark:text-white/80',
              )}
            >
              {station.isActive ? t('status.active') : t('status.inactive')}
            </Badge>
          )}
          {station.degradedMode !== undefined && (
            <Badge
              variant="outline"
              className={cn(
                station.degradedMode
                  ? 'border-amber-600/40 bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-400'
                  : 'text-muted-foreground',
              )}
            >
              {station.degradedMode ? t('stations.modeDegraded') : t('stations.modeNormal')}
            </Badge>
          )}
        </span>
      ),
    },
  ]

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-4 pb-8">
      {/* Carte : repères Fuel uniformes. */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <div className="h-[420px] md:h-[500px]">
          <StationMap
            stations={filtered}
            selectedId={selectedId}
            onSelect={setSelectedId}
            ariaLabel={t('stations.mapFuel')}
            showControls={false}
            showSelectedBlock={false}
            framed={false}
            variant="home"
            uniformMarkers
            className="h-full w-full"
          />
        </div>
      </div>

      {/* Table : attributs réels de la base, lignes synchronisées avec la carte. */}
      <section aria-labelledby="particulier-stations-title" className="space-y-4">
        <div className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <h1 id="particulier-stations-title" className="text-xl font-bold tracking-tight sm:text-2xl">
              {t('clientNav.particulier.stations')}
            </h1>
            <p className="text-muted-foreground mt-0.5 text-sm" role="status">
              {t('stations.stationsShown', { count: filtered.length })}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div role="tablist" aria-label={t('stations.colStatus')} className="inline-flex items-center gap-1 rounded-md bg-muted p-1">
              {(
                [
                  { value: 'all', label: t('stations.filterAll') },
                  { value: 'active', label: t('status.active') },
                  { value: 'inactive', label: t('status.inactive') },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === tab.value}
                  onClick={() => setStatusFilter(tab.value)}
                  className={cn(
                    'min-h-10 rounded-md px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                    statusFilter === tab.value
                      ? 'bg-brand text-brand-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <div role="tablist" aria-label={t('stations.modeAll')} className="inline-flex items-center gap-1 rounded-md bg-muted p-1">
              {(
                [
                  { value: 'all', label: t('stations.modeAll') },
                  { value: 'normal', label: t('stations.modeNormal') },
                  { value: 'degraded', label: t('stations.modeDegraded') },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={modeFilter === tab.value}
                  onClick={() => setModeFilter(tab.value)}
                  className={cn(
                    'min-h-10 rounded-md px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                    modeFilter === tab.value
                      ? 'bg-brand text-brand-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <ReusableTable
          columns={columns}
          data={filtered}
          rowKey="id"
          searchable={false}
          selectable={false}
          initialPageSize={100}
          onRowClick={(station) => setSelectedId(station.id)}
          loading={isLoading}
          error={isError ? true : undefined}
          errorMessage={t('common.loadError')}
          errorTitle={t('common.loadError')}
          onRetry={() => void refetch()}
          emptyMessage="Aucune station à afficher pour le moment. Déplacez la carte ou retirez un filtre."
          exportFilename={t('clientNav.particulier.stations', 'Stations')}
          exportRows={filtered}
          exportColumns={[
            { label: t('stations.colStation'), value: (station) => `${station.name}${station.code ? ` (${station.code})` : ''}` },
            { label: t('stations.colPhone'), value: (station) => station.phone ?? '—' },
            { label: t('stations.colEmail'), value: (station) => station.email ?? '—' },
            { label: t('stations.colStatus'), value: (station) => [station.isActive !== undefined ? (station.isActive ? t('status.active') : t('status.inactive')) : null, station.degradedMode !== undefined ? (station.degradedMode ? t('stations.modeDegraded') : t('stations.modeNormal')) : null].filter(Boolean).join(' / ') || '—' },
          ]}
        />
      </section>
    </div>
  )
}
