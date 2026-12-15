// Page Réseau publique : en-tête factuel, annuaire (une seule recherche, filtres
// qui produisent des résultats, liste + carte + fiche) et bandeau d'aide.
// Données : GET /api/v1/reseau/stations/ via useReseauStations.
// Zéro orange ici (réservé aux CTA marketing).
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { Info } from 'lucide-react'
import { StationsExplorer } from '@/components/stations'
import { StationsHeader } from '@/components/stations/explorer/StationsHeader'
import { ROUTE_PATHS } from '@/routes/routes'
import { useReseauStations } from '@/services/queries'

export function StationsPage() {
  const { t } = useTranslation()
  const { data: stations, isLoading, isError, refetch } = useReseauStations()

  return (
    <div className="overflow-x-clip">
      <StationsHeader stations={stations} isLoading={isLoading} />

      <section aria-label={t('stations.title')} className="bg-muted/30">
        <StationsExplorer
          stations={stations}
          isLoading={isLoading}
          isError={isError}
          onRetry={() => void refetch()}
          mapAriaLabel={t('home.mapAriaLabel')}
          syncUrl
        />
      </section>

      <section className="border-border bg-background border-t">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-6 sm:px-6 lg:px-8">
          <p className="text-muted-foreground inline-flex items-center gap-2 text-sm">
            <Info className="size-4 shrink-0" aria-hidden="true" />
            {t('stations.helpText')}
          </p>
          <Link
            to={ROUTE_PATHS.contact}
            className="text-brand text-sm font-bold underline decoration-brand/30 underline-offset-4 hover:decoration-brand"
          >
            {t('footer.contactLink')}
          </Link>
        </div>
      </section>
    </div>
  )
}
