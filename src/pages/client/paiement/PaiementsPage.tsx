import { useClientPaths } from '@/hooks'
import { PaiementsListPage } from './pages/PaiementsListPage'

export function PaiementsPage() {
  const paths = useClientPaths()
  return <PaiementsListPage basePath={paths.paiement ?? paths.dashboard} />
}
