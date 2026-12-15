// Fidélité particulier : même structure que l'espace entreprise
// (4 stats + onglets Comptes / Mouvements / Programmes sur /finance/*),
// avec en plus l'onglet Catalogue (échange de points via /clients/moi/).
//
// - Solde, cumulés, utilisés : GET /clients/moi/fidelite/ (scopé client).
// - Comptes / Mouvements / Programmes : composants entreprise réutilisés tels
//   quels (pagination serveur, mêmes endpoints).
// - Échange : POST …/fidelite/echanger/ depuis l'onglet Catalogue.
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Award,
  Car,
  Coins,
  CupSoda,
  Flame,
  Fuel,
  Gift,
  Smartphone,
  Wrench,
} from 'lucide-react'
import { EmptyState } from '@/components/common'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { KpiCard } from '@/components/ui/kpi-card'
import { Modal, ModalFooter } from '@/components/ui/modal'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useToast } from '@/components/ui/toast'
import { useProgrammeFideliteList } from '../hooks'
import { useEchangerRecompense, useMyFidelite } from '../customer/hooks'
import type { FideliteRecompense } from '../customer/types'
import { ComptesFidelitePage } from './ComptesFidelitePage'
import { MouvementsFidelitePage } from './MouvementsFidelitePage'
import { ProgrammesFidelitePage } from './ProgrammesFidelitePage'
import { formatPoints } from '@/utils'

const REWARD_ICONS = {
  Fuel: Fuel,
  Smartphone: Smartphone,
  Car: Car,
  CupSoda: CupSoda,
  Wrench: Wrench,
} as const

function RewardVisuel({ recompense }: { recompense: FideliteRecompense }) {
  if (recompense.visuel?.startsWith('http')) {
    return (
      <img
        src={recompense.visuel}
        alt=""
        aria-hidden="true"
        className="size-10 rounded-lg object-cover"
      />
    )
  }
  const Icon = REWARD_ICONS[recompense.visuel as keyof typeof REWARD_ICONS] ?? Gift
  return <Icon className="size-5" aria-hidden="true" />
}

export function CustomerLoyaltyPage() {
  const { t } = useTranslation()
  const { toast } = useToast()
  const { data: fidelite, isLoading, isError, error, refetch } = useMyFidelite()
  const programmesQuery = useProgrammeFideliteList({ page_size: 200, est_actif: true })
  const echanger = useEchangerRecompense()

  const [recompenseToRedeem, setRecompenseToRedeem] = useState<FideliteRecompense | null>(null)
  const [redeeming, setRedeeming] = useState(false)

  const solde = fidelite?.solde_points ?? 0
  const recompenses = fidelite?.recompenses ?? []
  const programmesActifs = programmesQuery.data?.count ?? 0

  const confirmRedeem = async () => {
    if (!recompenseToRedeem) return
    setRedeeming(true)
    try {
      await echanger.mutateAsync(recompenseToRedeem.id)
      toast.success(t('loyalty.redeemed'))
      setRecompenseToRedeem(null)
    } catch {
      toast.error(t('loyalty.exchangeError'))
    } finally {
      setRedeeming(false)
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t('account.loyalty')}</h1>
          <p className="text-muted-foreground text-sm">{t('loyalty.subtitle')}</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    )
  }

  if (isError || !fidelite) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t('account.loyalty')}</h1>
          <p className="text-muted-foreground text-sm">{t('loyalty.subtitle')}</p>
        </div>
        <Card>
          <CardContent className="p-0">
            <EmptyState
              title={t('common.loadError')}
              description={error instanceof Error ? error.message : undefined}
              action={
                <Button variant="outline" onClick={() => void refetch()}>
                  {t('common.retry')}
                </Button>
              }
            />
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t('account.loyalty')}</h1>
        <p className="text-muted-foreground text-sm">{t('loyalty.subtitle')}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label={t('loyalty.points')}
          value={formatPoints(solde)}
          icon={<Flame className="size-5" aria-hidden="true" />}
          tone="brand"
        />
        <KpiCard
          label={t('loyalty.cumulated')}
          value={formatPoints(fidelite.points_cumules_total)}
          icon={<Coins className="size-5" aria-hidden="true" />}
          tone="secondary"
        />
        <KpiCard
          label={t('loyalty.used')}
          value={formatPoints(fidelite.points_utilises_total)}
          icon={<Gift className="size-5" aria-hidden="true" />}
          tone="brand"
        />
        <KpiCard
          label={t('loyalty.programTitle')}
          value={programmesQuery.isLoading ? '…' : programmesActifs.toString()}
          hint={fidelite.programme?.nom ?? t('loyalty.noProgram')}
          icon={<Award className="size-5" aria-hidden="true" />}
          tone="tertiary"
        />
      </div>

      <Tabs defaultValue="catalogue">
        <TabsList aria-label={t('account.loyalty')}>
          <TabsTrigger value="catalogue">{t('loyalty.tabCatalogue')}</TabsTrigger>
          <TabsTrigger value="comptes">{t('loyalty.tabComptes')}</TabsTrigger>
          <TabsTrigger value="mouvements">{t('loyalty.tabMouvements')}</TabsTrigger>
          <TabsTrigger value="programmes">{t('loyalty.tabProgrammes')}</TabsTrigger>
        </TabsList>

        <TabsContent value="catalogue">
          <Card>
            <CardHeader>
              <CardTitle>{t('loyalty.rewardsTitle')}</CardTitle>
              <CardDescription>{t('loyalty.rewardsSubtitle')}</CardDescription>
            </CardHeader>
            <CardContent>
              {recompenses.length === 0 ? (
                <EmptyState title={t('loyalty.noRewards')} />
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {recompenses.map((recompense) => {
                    const affordable = solde >= recompense.cout_points
                    return (
                      <div
                        key={recompense.id}
                        className={`border-muted flex flex-col gap-3 rounded-xl border p-4 ${affordable ? '' : 'opacity-60'}`}
                      >
                        <div className="bg-brand/10 text-brand flex size-10 items-center justify-center rounded-lg">
                          <RewardVisuel recompense={recompense} />
                        </div>
                        <div>
                          <p className="font-semibold leading-snug">{recompense.nom}</p>
                          {recompense.description && (
                            <p className="text-muted-foreground mt-1 text-xs">
                              {recompense.description}
                            </p>
                          )}
                        </div>
                        <div className="mt-auto flex items-center justify-between gap-2">
                          <Badge variant={affordable ? 'default' : 'secondary'}>
                            {formatPoints(recompense.cout_points)} {t('loyalty.pts')}
                          </Badge>
                          <Button
                            size="sm"
                            variant={affordable ? 'default' : 'outline'}
                            disabled={!affordable}
                            onClick={() => setRecompenseToRedeem(recompense)}
                          >
                            {t('loyalty.redeem')}
                          </Button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="comptes">
          <ComptesFidelitePage />
        </TabsContent>
        <TabsContent value="mouvements">
          <MouvementsFidelitePage />
        </TabsContent>
        <TabsContent value="programmes">
          <ProgrammesFidelitePage />
        </TabsContent>
      </Tabs>

      <Modal
        open={recompenseToRedeem !== null}
        onClose={() => setRecompenseToRedeem(null)}
        title={t('loyalty.confirmRedeem')}
        description={recompenseToRedeem?.nom}
      >
        <p className="text-muted-foreground text-sm">
          {t('loyalty.confirmRedeemHint')}{' '}
          {recompenseToRedeem ? formatPoints(recompenseToRedeem.cout_points) : ''}{' '}
          {t('loyalty.pts')}.
        </p>
        <ModalFooter>
          <Button variant="outline" onClick={() => setRecompenseToRedeem(null)}>
            {t('common.cancel')}
          </Button>
          <Button onClick={() => void confirmRedeem()} disabled={redeeming}>
            {t('loyalty.redeem')}
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  )
}
