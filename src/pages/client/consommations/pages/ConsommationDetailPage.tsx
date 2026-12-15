import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState, PageHeader } from '@/components/common'
import { useConsommationDetail } from '../hooks'
import { formatAmountWithCurrency } from '@/utils'

function formatDate(value?: string | null): string {
  if (!value) return '—'
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(value),
  )
}

function formatMoney(value?: string | null): string {
  if (value == null || value === '') return '—'
  const amount = Number(value)
  return Number.isFinite(amount) ? formatAmountWithCurrency(amount, 'BIF') : '—'
}

export function ConsommationDetailPage() {
  const { t } = useTranslation()
  const { vehiculeId } = useParams<{ vehiculeId: string }>()

  const { data: item, isLoading, isError, refetch } = useConsommationDetail(vehiculeId ?? null)

  if (isLoading) {
    return (
      <div className="space-y-4 p-3">
        <PageHeader title={t('common.loading')} />
        <div className="space-y-3">
          {Array.from({ length: 5 }, (_, index) => (
            <Skeleton key={index} className="h-12 w-full rounded-xl" />
          ))}
        </div>
      </div>
    )
  }
  if (isError || !item) {
    return (
      <div className="p-3">
        <PageHeader title={t('consommation.title')} subtitle={t('consommation.description')} />
        <EmptyState
          title={t('common.error')}
          action={
            <Button variant="outline" onClick={() => void refetch()}>
              {t('common.retry')}
            </Button>
          }
        />
      </div>
    )
  }

  return (
    <div className="space-y-6 p-3">
      <PageHeader
        title={item.immatriculation}
        subtitle={[item.marque, item.modele].filter(Boolean).join(' ') || undefined}
        actions={
          <Button variant="outline" asChild>
            <Link to="/consommation">
              <ArrowLeft className="size-4" aria-hidden="true" />
              {t('common.back')}
            </Link>
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t('consommation.details')}</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
          <div>
            <span className="text-muted-foreground text-xs font-medium uppercase">
              {t('consommation.fields.immatriculation')}
            </span>
            <p className="font-mono">{item.immatriculation}</p>
          </div>
          <div>
            <span className="text-muted-foreground text-xs font-medium uppercase">
              {t('consommation.fields.vehicule')}
            </span>
            <p>{[item.marque, item.modele].filter(Boolean).join(' ') || '—'}</p>
          </div>
          <div>
            <span className="text-muted-foreground text-xs font-medium uppercase">
              {t('consommation.fields.nomClient')}
            </span>
            <p>{item.nom_client}</p>
          </div>
          <div>
            <span className="text-muted-foreground text-xs font-medium uppercase">
              {t('consommation.fields.nbTransactions')}
            </span>
            <p>
              <Badge variant="secondary" className="rounded-sm">
                {item.nb_transactions}
              </Badge>
            </p>
          </div>
          <div>
            <span className="text-muted-foreground text-xs font-medium uppercase">
              {t('consommation.fields.volumeTotal')}
            </span>
            <p>{item.volume_total == null ? '—' : `${Number(item.volume_total).toLocaleString('fr-FR')} L`}</p>
          </div>
          <div>
            <span className="text-muted-foreground text-xs font-medium uppercase">
              {t('consommation.fields.montantTotal')}
            </span>
            <p>{formatMoney(item.montant_total)}</p>
          </div>
          <div>
            <span className="text-muted-foreground text-xs font-medium uppercase">
              {t('consommation.fields.premiereTransaction')}
            </span>
            <p>{formatDate(item.premiere_transaction)}</p>
          </div>
          <div>
            <span className="text-muted-foreground text-xs font-medium uppercase">
              {t('consommation.fields.derniereTransaction')}
            </span>
            <p>{formatDate(item.derniere_transaction)}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}