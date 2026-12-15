import { ArrowLeft } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useSpaceRoutes } from '@/hooks'
import { Link, useParams } from 'react-router-dom'
import QRCode from 'react-qr-code'
import { useQuery } from '@tanstack/react-query'
import { PageHeader, StatusBadge } from '@/components/common'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  useCardOperations,
  useClientSupport,
  useStatutsSupportRef,
  useTypesSupportRef,
} from '@/services/queries'
import { formatAmountWithCurrency, formatDate, formatVolume } from '@/utils'
import { supportStatusKind, toUiSupport } from './supportMapping'
import { useCommandeList } from '@/pages/client/supports/order/hooks'
import { useDevises } from '@/pages/client/commandes/hooks'
import { getClientSupportQrCode } from '@/services/supports'

export function CardDetailPage() {
  const { t } = useTranslation()
  const routes = useSpaceRoutes()
  const { id } = useParams<{ id: string }>()
  const { data: support, isLoading } = useClientSupport(id)
  const { data: typesSupport = [] } = useTypesSupportRef()
  const { data: statutsSupport = [] } = useStatutsSupportRef()
  const { data: operations = [] } = useCardOperations(id ?? '')
  const { data: commandes = [] } = useCommandeList()
  const { data: devises = [] } = useDevises()
  const { data: qr } = useQuery({
    queryKey: ['client-support-qr', id],
    queryFn: () => getClientSupportQrCode(id!),
    enabled: Boolean(id),
  })

  const card = support
    ? toUiSupport(support, typesSupport, statutsSupport)
    : undefined
  const referenceCommande = card?.commande
    ? commandes.find((commande) => commande.id === card.commande)?.reference_paiement
    : null
  const commandeCarte = card?.commande
    ? commandes.find((commande) => commande.id === card.commande)
    : undefined
  const devise = devises.find((item) => item.id === commandeCarte?.devise)?.code ||
    devises.find((item) => item.id === commandeCarte?.devise)?.symbole || 'BIF'

  if (isLoading) {
    return (
      <div className="space-y-4 p-3">
        <PageHeader title={t('common.loading')} />
        <Skeleton className="h-36 w-full rounded-xl" />
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    )
  }

  if (!card) {
    return (
      <div className="space-y-4 p-3">
        <PageHeader title={t('cardsTickets.cardDetail')} />
        <p className="text-muted-foreground text-sm">{t('common.noData')}</p>
        <Button variant="outline" asChild>
          <Link to={routes.supports!}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            {t('common.back')}
          </Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6 p-3">
      <PageHeader
        title={t('cardsTickets.cardDetail')}
        subtitle={card.numero_unique}
        actions={
          <Button variant="outline" asChild>
            <Link to={routes.supports!}>
              <ArrowLeft className="size-4" aria-hidden="true" />
              {t('common.back')}
            </Link>
          </Button>
        }
      />
      <Card>
        <CardHeader>
          <CardTitle>{card.numero_unique}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <p className="text-muted-foreground">{t('cardsTickets.vehicle')}</p>
            <p className="font-medium">{card.vehicule_display ?? '—'}</p>
          </div>
          <div>
            <p className="text-muted-foreground">{t('cardsTickets.orderReference')}</p>
            <p className="font-medium">{referenceCommande ?? '—'}</p>
          </div>
          <div>
            <p className="text-muted-foreground">{t('cardsTickets.balance')}</p>
            <p className="font-medium">{formatAmountWithCurrency(card.solde_montant, devise)}</p>
          </div>
          <div>
            <p className="text-muted-foreground">{t('cardsTickets.volume')}</p>
            <p className="font-medium">{formatVolume(card.solde_volume ?? 0)}</p>
          </div>
          <div>
            <p className="text-muted-foreground">{t('common.status')}</p>
            <StatusBadge status={supportStatusKind(card)} />
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t('cardsTickets.qrTitle')}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-4">
          <div className="rounded-xl border bg-white p-4">
            <QRCode value={qr?.token ?? card.qr_code_data ?? ''} size={260} />
          </div>
          <p className="text-muted-foreground max-w-md text-center text-sm">
            {t('cardsTickets.qrHint')}
          </p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t('cardsTickets.operations')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {operations.length === 0 ? (
            <p className="text-muted-foreground text-sm">{t('common.noData')}</p>
          ) : (
            operations.map((operation) => (
              <div
                key={operation.id}
                className="border-muted flex items-center justify-between gap-3 rounded-lg border p-3 text-sm"
              >
                <div>
                  <p className="font-medium">{operation.description}</p>
                  <p className="text-muted-foreground text-xs">{formatDate(operation.date)}</p>
                </div>
                <div className="text-right">
                  <Badge variant="secondary">{operation.type}</Badge>
                  {operation.amount > 0 && (
                    <p className="mt-1 font-medium">{formatAmountWithCurrency(operation.amount, devise)}</p>
                  )}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  )
}
