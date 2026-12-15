// Module Fidélité (Espace Client Entreprise) : point d'entrée unique du parcours
// comptes → mouvements de points → programmes STAR OIL.
import { useMemo } from 'react'
import { Award, Coins, Gift } from 'lucide-react'
import { PageHeader } from '@/components/common'
import { KpiCard } from '@/components/ui/kpi-card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { formatPoints } from '@/utils'
import { useCompteFideliteList, useProgrammeFideliteList } from '../hooks'
import { ComptesFidelitePage } from './ComptesFidelitePage'
import { MouvementsFidelitePage } from './MouvementsFidelitePage'
import { ProgrammesFidelitePage } from './ProgrammesFidelitePage'

const TOUTES = { page_size: 200 }

export function EnterpriseFidelitePage() {
  const comptesQuery = useCompteFideliteList(TOUTES)
  const programmesQuery = useProgrammeFideliteList({ ...TOUTES, est_actif: true })

  const loading = comptesQuery.isLoading || programmesQuery.isLoading

  const { totalComptes, pointsCumules, pointsUtilises } = useMemo(() => {
    const comptes = comptesQuery.data?.results ?? []
    return {
      totalComptes: comptesQuery.data?.count ?? 0,
      pointsCumules: comptes.reduce((total, compte) => total + (compte.points_cumules_total ?? 0), 0),
      pointsUtilises: comptes.reduce(
        (total, compte) => total + (compte.points_utilises_total ?? 0),
        0,
      ),
    }
  }, [comptesQuery.data])

  const valeur = (count: number) => (loading ? '…' : count.toString())

  return (
    <div className="space-y-4 p-3">
      <PageHeader
        title="Fidélité"
        subtitle="Comptes de points, mouvements et programmes de fidélité STAR OIL"
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Comptes de fidélité"
          value={valeur(totalComptes)}
          icon={<Award className="size-5" aria-hidden="true" />}
          tone="brand"
          skeleton={loading}
        />
        <KpiCard
          label="Points cumulés"
          value={loading ? '…' : formatPoints(pointsCumules)}
          hint="Sur l'ensemble des comptes"
          icon={<Coins className="size-5" aria-hidden="true" />}
          tone="secondary"
          skeleton={loading}
        />
        <KpiCard
          label="Points utilisés"
          value={loading ? '…' : formatPoints(pointsUtilises)}
          icon={<Gift className="size-5" aria-hidden="true" />}
          tone="brand"
          skeleton={loading}
        />
        <KpiCard
          label="Programmes actifs"
          value={valeur(programmesQuery.data?.count ?? 0)}
          icon={<Award className="size-5" aria-hidden="true" />}
          tone="tertiary"
          skeleton={loading}
        />
      </div>

      <Tabs defaultValue="comptes">
        <TabsList>
          <TabsTrigger value="comptes">Comptes</TabsTrigger>
          <TabsTrigger value="mouvements">Mouvements</TabsTrigger>
          <TabsTrigger value="programmes">Programmes</TabsTrigger>
        </TabsList>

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
    </div>
  )
}