import { useNavigate, useParams } from 'react-router-dom'
import { useSpaceRoutes } from '@/hooks'
import { useTranslation } from 'react-i18next'
import { ArrowLeft } from 'lucide-react'
import { EmptyState, PageHeader, StatusBadge } from '@/components/common'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useClaims } from '@/services/queries'
import { formatDateTime } from '@/utils'
import { cn } from '@/lib/utils'

export function ClaimDetailsPage() {
  const { id = '' } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { t } = useTranslation()
  const { data: claims, isLoading, isError } = useClaims()
  const claim = claims?.find((item) => item.id === id)
  const routes = useSpaceRoutes()
  const listPath = routes.reclamations ?? routes.root

  if (isLoading) {
    return (
      <div className="space-y-4 p-3">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    )
  }

  if (isError || !claim) {
    return (
      <div className="space-y-4 p-3">
        <PageHeader title={t('claims.detailTitle')} />
        <EmptyState
          title={t('common.noResults')}
          action={
            <Button onClick={() => navigate(listPath)}>
              <ArrowLeft className="size-4" aria-hidden="true" />
              {t('claims.backToList')}
            </Button>
          }
        />
      </div>
    )
  }

  return (
    <div className="space-y-4 p-3">
      <PageHeader
        title={claim.reference}
        subtitle={t('claims.detailTitle')}
        actions={
          <Button variant="outline" onClick={() => navigate(listPath)}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            {t('claims.backToList')}
          </Button>
        }
      />
      <Card>
        <CardContent className="space-y-4 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={claim.status} />
            <Badge variant="secondary">{t(`claims.types.${claim.type}`)}</Badge>
          </div>
          <div>
            <h2 className="font-semibold">{claim.object}</h2>
            <p className="text-muted-foreground mt-1 text-sm">{formatDateTime(claim.date)}</p>
          </div>
          <p className="text-sm">{claim.description}</p>
          {claim.transactionId && (
            <p className="text-muted-foreground text-sm">
              {t('claims.linkedTx')} {claim.transactionId.toUpperCase()}
            </p>
          )}
          <div className="space-y-3 border-t pt-4">
            {claim.messages.map((message) => (
              <div
                key={message.id}
                className={cn(
                  'max-w-[85%] rounded-xl border p-3',
                  message.author === 'client'
                    ? 'bg-primary text-primary-foreground ml-auto border-transparent'
                    : 'bg-muted',
                )}
              >
                <p className="text-sm">{message.message}</p>
                <p
                  className={cn(
                    'mt-1 text-xs',
                    message.author === 'client'
                      ? 'text-primary-foreground/70'
                      : 'text-muted-foreground',
                  )}
                >
                  {formatDateTime(message.date)}
                </p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
