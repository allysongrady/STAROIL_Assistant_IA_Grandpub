// Détail d'un incident — commun à tous les espaces client.
import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowLeft } from 'lucide-react'
import { EmptyState, PageHeader, StatusBadge } from '@/components/common'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useClientPaths } from '@/hooks'
import { incidentTypeKey } from '../typeLabel'
import { useCustomerClaims } from '@/services/queries'
import { formatDateTime } from '@/utils'

interface IncidentDetailsPageProps {
  id?: string
  embedded?: boolean
}

export function IncidentDetailsPage({ id: idProp, embedded = false }: IncidentDetailsPageProps = {}) {
  const params = useParams<{ id: string }>()
  const id = idProp ?? params.id ?? ''
  const navigate = useNavigate()
  const { t } = useTranslation()
  const routes = useClientPaths()
  const { data: incidents, isLoading, isError } = useCustomerClaims()
  const incident = incidents?.find((item) => item.id === id)
  const listPath = routes.incidents ?? routes.root
  const typeKey = incidentTypeKey(incident?.type)

  if (isLoading) {
    return (
      <div className="space-y-4 p-3">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    )
  }

  if (isError || !incident) {
    if (embedded) {
      return (
        <EmptyState
          title={t('common.noResults')}
          description={isError ? t('common.loadError') : undefined}
        />
      )
    }
    return (
      <div className="space-y-4 p-3">
        <PageHeader title={t('incidents.detailTitle')} />
        <EmptyState
          title={t('common.noResults')}
          action={
            <Button onClick={() => navigate(listPath)}>
              <ArrowLeft className="size-4" aria-hidden="true" />
              {t('incidents.backToList')}
            </Button>
          }
        />
      </div>
    )
  }

  const body = (
    <Card>
      <CardContent className="space-y-4 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={incident.status} />
          <Badge variant="secondary" className="rounded-sm">
            {typeKey ? t(`incidents.types.${typeKey}`, { defaultValue: typeKey }) : '—'}
          </Badge>
        </div>
        <div>
          <h2 className="font-semibold">{incident.object || incident.description}</h2>
          <p className="text-muted-foreground mt-1 text-sm">{formatDateTime(incident.date)}</p>
        </div>
        <p className="text-sm">{incident.description}</p>
        {incident.transactionId && (
          <p className="text-muted-foreground text-sm">
            {t('incidents.linkedTx')} {incident.transactionId.toUpperCase()}
          </p>
        )}
      </CardContent>
    </Card>
  )

  if (embedded) return <div className="space-y-4">{body}</div>

  return (
    <div className="space-y-4 p-3">
      <PageHeader
        title={incident.reference}
        subtitle={t('incidents.detailTitle')}
        actions={
          <Button variant="outline" onClick={() => navigate(listPath)}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            {t('incidents.backToList')}
          </Button>
        }
      />
      {body}
    </div>
  )
}
