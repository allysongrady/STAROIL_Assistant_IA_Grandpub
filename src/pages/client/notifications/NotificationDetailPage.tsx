// Détail d'une notification — commun à tous les espaces client.
//
// L'ouverture se fait depuis la liste sans appel serveur (pas d'endpoint
// unitaire) : on relit la notification dans le cache de la liste.
// `id` peut venir de la route ou d'une modale « Voir ».
import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowLeft } from 'lucide-react'
import { EmptyState, PageHeader } from '@/components/common'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useClientPaths } from '@/hooks'
import { useNotifications } from '@/services/queries'
import { formatDateTime } from '@/utils'

interface NotificationDetailPageProps {
  /** Identifiant fourni par une modale ; la route reste la source par défaut. */
  id?: string
  /** Masque l'en-tête de page et le retour (rendu embarqué dans une modale). */
  embedded?: boolean
}

export function NotificationDetailPage({ id: idProp, embedded = false }: NotificationDetailPageProps = {}) {
  const params = useParams<{ id: string }>()
  const id = idProp ?? params.id ?? ''
  const navigate = useNavigate()
  const { t } = useTranslation()
  const paths = useClientPaths()
  const { data: notifications, isLoading, isError } = useNotifications()
  const notification = notifications?.find((item) => item.id === id)
  const listPath = paths.notifications ?? paths.dashboard

  if (isLoading) {
    return (
      <div className="space-y-4 p-3">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    )
  }

  if (isError || !notification) {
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
        <PageHeader title={t('account.notifications')} />
        <EmptyState
          title={t('common.noResults')}
          action={
            <Button onClick={() => navigate(listPath)}>
              <ArrowLeft className="size-4" aria-hidden="true" />
              {t('notificationsPage.backToList')}
            </Button>
          }
        />
      </div>
    )
  }

  const body = (
    <Card>
      <CardContent className="space-y-4 p-4">
        <Badge variant="secondary">
          {t(`notificationsPage.types.${notification.type}`, {
            defaultValue: notification.type,
          })}
        </Badge>
        <p className="whitespace-pre-wrap text-sm leading-7">{notification.message}</p>
      </CardContent>
    </Card>
  )

  if (embedded) {
    return (
      <div className="space-y-4">
        <div>
          <p className="font-medium">{notification.title}</p>
          <p className="text-muted-foreground text-sm">{formatDateTime(notification.date)}</p>
        </div>
        {body}
      </div>
    )
  }

  return (
    <div className="space-y-4 p-3">
      <PageHeader
        title={notification.title}
        subtitle={formatDateTime(notification.date)}
        actions={
          <Button variant="outline" onClick={() => navigate(listPath)}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            {t('notificationsPage.backToList')}
          </Button>
        }
      />
      {body}
    </div>
  )
}
