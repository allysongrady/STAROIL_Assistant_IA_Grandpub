// Ligne d'annuaire d'une station : nom, statut horodaté, adresse, horaires,
// moyens de paiement, distance puis deux actions utiles (Itinéraire, Détails).
// Pas de rang ni de badge « recommandé » : l'ordre vient du tri choisi.
import { useTranslation } from 'react-i18next'
import { ChevronRight, Clock, Heart, MapPin, Navigation } from 'lucide-react'
import { SUPPORT_ICONS, SUPPORT_LABEL_KEYS } from '@/components/common'
import { cn } from '@/lib/utils'
import type { Station } from '@/types'
import { StationStatus } from './StationStatus'
import { formatDecimal, shortName } from './utils'

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2'

const ACTION_BASE =
  'inline-flex h-11 items-center justify-center gap-2 rounded-[5px] text-sm font-bold transition-colors'

export function StationCard({
  station,
  distance,
  selected,
  highlighted,
  favorite,
  onToggleFavorite,
  onHover,
  onOpenDetail,
  itemRef,
}: {
  station: Station
  distance: number | null
  selected: boolean
  highlighted: boolean
  favorite: boolean
  onToggleFavorite?: (id: string) => void
  onHover: (id: string | null) => void
  onOpenDetail: (id: string) => void
  itemRef: (element: HTMLLIElement | null) => void
}) {
  const { t, i18n } = useTranslation()
  const visibleServices = station.services.slice(0, 3)
  const extraServices = station.services.length - visibleServices.length
  const distanceValue =
    distance === null
      ? null
      : t('stations.distanceKm', { distance: formatDecimal(distance, i18n.language) })

  return (
    <li
      ref={itemRef}
      onMouseEnter={() => onHover(station.id)}
      onMouseLeave={() => onHover(null)}
      className={cn(
        'group relative transition-colors',
        (selected || highlighted) && 'bg-accent/60',
      )}
    >
      {/* Rail de statut : repère de balayage vertical sans jouer sur le texte. */}
      <span
        aria-hidden="true"
        className={cn(
          'absolute inset-y-0 left-0 w-[3px]',
          station.openNow ? 'bg-green-600' : 'bg-transparent',
        )}
      />

      <article className="flex flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:gap-6 sm:px-5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
            <h3 className="text-[15px] leading-snug font-bold">{shortName(station.name)}</h3>
            <StationStatus station={station} />
            {distanceValue !== null && (
              <span className="text-muted-foreground text-xs font-semibold tabular-nums">
                {distanceValue}
              </span>
            )}
          </div>

          {(station.address || station.city) && (
            <p className="text-muted-foreground mt-1 flex items-center gap-1.5 text-sm">
              <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">
                {station.address}
                {station.address && station.city ? ', ' : ''}
                {station.city}
              </span>
            </p>
          )}

          <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2">
            <p className="text-muted-foreground inline-flex items-center gap-1.5 text-xs">
              <Clock className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="tabular-nums">
                {station.hours || t('stations.hoursUnknown')}
              </span>
            </p>

            {visibleServices.length > 0 && (
              <ul className="flex items-center gap-1.5" aria-label={t('stations.filterPayments')}>
                {visibleServices.map((service) => {
                  const Icon = SUPPORT_ICONS[service]
                  const label = t(SUPPORT_LABEL_KEYS[service])
                  return (
                    <li
                      key={service}
                      title={label}
                      className="bg-accent text-brand flex size-7 items-center justify-center rounded-[5px]"
                    >
                      <Icon className="size-3.5" aria-hidden="true" />
                      <span className="sr-only">{label}</span>
                    </li>
                  )
                })}
                {extraServices > 0 && (
                  <li
                    title={station.services
                      .slice(3)
                      .map((service) => t(SUPPORT_LABEL_KEYS[service]))
                      .join(', ')}
                    className="bg-accent text-brand flex h-7 items-center rounded-[5px] px-2 text-[11px] font-bold"
                  >
                    +{extraServices}
                    <span className="sr-only">
                      {station.services
                        .slice(3)
                        .map((service) => t(SUPPORT_LABEL_KEYS[service]))
                        .join(', ')}
                    </span>
                  </li>
                )}
              </ul>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 max-sm:w-full">
          {onToggleFavorite && (
            <button
              type="button"
              onClick={() => onToggleFavorite(station.id)}
              aria-pressed={favorite}
              aria-label={shortName(station.name)}
              className={cn(
                'flex size-11 shrink-0 items-center justify-center rounded-[5px] transition-colors',
                FOCUS_RING,
                favorite ? 'text-brand' : 'text-muted-foreground hover:text-brand',
              )}
            >
              <Heart className={cn('size-5', favorite && 'fill-current')} aria-hidden="true" />
            </button>
          )}

          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${station.lat},${station.lng}`}
            target="_blank"
            rel="noreferrer"
            className={cn(
              ACTION_BASE,
              'bg-brand text-brand-foreground hover:bg-brand/90 flex-1 px-4 sm:flex-none',
              FOCUS_RING,
            )}
          >
            <Navigation className="size-4 shrink-0" aria-hidden="true" />
            {t('stations.directions')}
          </a>

          <button
            type="button"
            onClick={() => onOpenDetail(station.id)}
            className={cn(
              ACTION_BASE,
              'border-border hover:border-brand hover:text-brand border px-3.5',
              FOCUS_RING,
            )}
          >
            {t('stations.cardDetails')}
            <ChevronRight className="size-4 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </article>
    </li>
  )
}
