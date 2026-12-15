// Fiche d'une station : statut horodaté, actions (Itinéraire, Appeler,
// Partager) puis informations vérifiables — horaires, adresse copiable,
// téléphone, moyens de paiement, code réseau. Utilisée dans la colonne de
// gauche en desktop et dans une feuille basse sur mobile.
import { useTranslation } from 'react-i18next'
import {
  ChevronLeft,
  Clock,
  Code2,
  Copy,
  MapPin,
  Navigation,
  Phone,
  Share2,
  type LucideIcon,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { SUPPORT_ICONS, SUPPORT_LABEL_KEYS } from '@/components/common'
import { useToast } from '@/components/ui/toast'
import { cn } from '@/lib/utils'
import type { Station } from '@/types'
import { StationStatus } from './StationStatus'
import { formatDecimal, shortName, slugify } from './utils'

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2'

const ACTION_BASE =
  'inline-flex h-11 items-center justify-center gap-2 rounded-[5px] px-4 text-sm font-bold transition-colors'

function DetailRow({
  icon: Icon,
  label,
  children,
}: {
  icon: LucideIcon
  label: string
  children: ReactNode
}) {
  return (
    <div className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-3 px-5 py-3.5 sm:grid-cols-[1.25rem_9rem_minmax(0,1fr)]">
      <Icon className="text-muted-foreground mt-0.5 size-4" aria-hidden="true" />
      <dt className="text-muted-foreground text-[11px] font-semibold tracking-[0.08em] uppercase">
        {label}
      </dt>
      <dd className="col-start-2 text-sm sm:col-start-3">{children}</dd>
    </div>
  )
}

export function StationDetail({
  station,
  distance,
  onBack,
}: {
  station: Station
  distance: number | null
  onBack?: () => void
}) {
  const { t, i18n } = useTranslation()
  const { toast } = useToast()
  const distanceValue =
    distance === null ? null : t('stations.distanceKm', { distance: formatDecimal(distance, i18n.language) })

  const copyAddress = async () => {
    try {
      const location = [station.address, station.city].filter(Boolean).join(', ')
      await navigator.clipboard.writeText(location ? `${station.name}, ${location}` : station.name)
      toast.success(t('stations.copied'))
    } catch {
      toast.error(t('common.error'))
    }
  }

  const shareStation = async () => {
    const url = `${window.location.origin}${window.location.pathname}?station=${slugify(station.name)}`
    try {
      if ('share' in navigator && typeof navigator.share === 'function') {
        await navigator.share({
          title: shortName(station.name),
          text: [station.address, station.city].filter(Boolean).join(', '),
          url,
        })
      } else {
        await navigator.clipboard.writeText(url)
        toast.success(t('stations.copied'))
      }
    } catch {
      /* partage annulé : silencieux */
    }
  }

  return (
    <div className="border-border bg-card overflow-hidden rounded-2xl border shadow-sm">
      <div className="p-5">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className={cn(
              'text-brand inline-flex min-h-9 items-center gap-1.5 text-sm font-bold underline decoration-brand/30 underline-offset-4',
              FOCUS_RING,
            )}
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
            {t('stations.backToList')}
          </button>
        )}

        <h2 className={cn('text-xl font-extrabold tracking-tight', onBack && 'mt-2')}>
          {shortName(station.name)}
        </h2>
        {(station.address || station.city) && (
          <p className="text-muted-foreground mt-1 text-sm">
            {station.address}
            {station.address && station.city ? ', ' : ''}
            {station.city}
          </p>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <StationStatus station={station} />
          {distanceValue !== null && (
            <span className="text-muted-foreground text-xs font-semibold tabular-nums">
              {distanceValue}
            </span>
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${station.lat},${station.lng}`}
            target="_blank"
            rel="noreferrer"
            className={cn(
              ACTION_BASE,
              'bg-brand text-brand-foreground hover:bg-brand/90 min-w-[9rem] flex-1',
              FOCUS_RING,
            )}
          >
            <Navigation className="size-4 shrink-0" aria-hidden="true" />
            {t('stations.directions')}
          </a>
          <a
            href={`tel:${station.phone.replace(/[\s_]+/g, '')}`}
            className={cn(
              ACTION_BASE,
              'border-border hover:border-brand hover:text-brand border',
              FOCUS_RING,
            )}
          >
            <Phone className="size-4 shrink-0" aria-hidden="true" />
            {t('stations.callAction')}
          </a>
          <button
            type="button"
            onClick={() => void shareStation()}
            className={cn(
              ACTION_BASE,
              'border-border text-muted-foreground hover:border-brand hover:text-brand border',
              FOCUS_RING,
            )}
          >
            <Share2 className="size-4 shrink-0" aria-hidden="true" />
            {t('stations.shareAction')}
          </button>
        </div>
      </div>

      <dl className="divide-border border-border divide-y border-t">
        <DetailRow icon={Clock} label={t('stations.colHours')}>
          <span className="font-medium tabular-nums">
            {station.hours || t('stations.hoursUnknown')}
          </span>
        </DetailRow>

        {(station.address || station.city) && (
          <DetailRow icon={MapPin} label={t('stations.addressLabel')}>
            {station.address && <p>{station.address}</p>}
            {station.city && <p className="text-muted-foreground text-xs">{station.city}</p>}
            <button
              type="button"
              onClick={() => void copyAddress()}
              className={cn(
                'text-brand mt-1.5 inline-flex min-h-9 items-center gap-1.5 text-xs font-bold underline decoration-brand/30 underline-offset-4',
                FOCUS_RING,
              )}
            >
              <Copy className="size-3.5" aria-hidden="true" />
              {t('stations.copyAction')}
            </button>
          </DetailRow>
        )}

        <DetailRow icon={Phone} label={t('stations.colPhone')}>
          {station.phone ? (
            <a
              href={`tel:${station.phone.replace(/[\s_]+/g, '')}`}
              className={cn(
                'font-medium underline decoration-brand/30 underline-offset-4 hover:text-brand',
                FOCUS_RING,
              )}
            >
              {station.phone}
            </a>
          ) : (
            <span className="text-muted-foreground">—</span>
          )}
        </DetailRow>

        <DetailRow icon={Navigation} label={t('stations.filterPayments')}>
          {station.services.length > 0 ? (
            <ul className="flex flex-wrap gap-1.5">
              {station.services.map((service) => {
                const Icon = SUPPORT_ICONS[service]
                return (
                  <li
                    key={service}
                    className="bg-accent text-brand inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold"
                  >
                    <Icon className="size-3.5" aria-hidden="true" />
                    {t(SUPPORT_LABEL_KEYS[service])}
                  </li>
                )
              })}
            </ul>
          ) : (
            <span className="text-muted-foreground">{t('stations.servicesUnknown')}</span>
          )}
        </DetailRow>

        {station.code && (
          <DetailRow icon={Code2} label={t('stations.codeLabel')}>
            <span className="font-mono text-xs">{station.code}</span>
          </DetailRow>
        )}
      </dl>
    </div>
  )
}
