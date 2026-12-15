// Module Tableau de bord / Accueil : une seule entrée pour tous les profils.
// L'interface diffère réellement entre gestion (entreprise) et parcours de
// service (particulier) : les deux vues vivent dans ce module, le point
// d'entrée choisit la vue autorisée par l'espace courant.
import { useClientType } from '@/hooks'
import { AccueilPage } from './AccueilPage'
import { EnterpriseDashboardPage } from './EnterpriseDashboardPage'

export { AccueilPage } from './AccueilPage'
export { EnterpriseDashboardPage } from './EnterpriseDashboardPage'

export function DashboardPage() {
  const clientType = useClientType()
  return clientType === 'particulier' ? <AccueilPage /> : <EnterpriseDashboardPage />
}
