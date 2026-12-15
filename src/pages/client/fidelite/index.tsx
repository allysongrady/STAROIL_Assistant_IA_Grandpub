// Module Fidélité : une seule entrée pour tous les profils.
//
// Les trois onglets (comptes, mouvements, programmes) sont partagés par tous
// les espaces. Seul le conteneur change :
//   - entreprise / directeur financier : KPI du compte entreprise ;
//   - particulier : solde du client et catalogue d'échanges.
// Les deux conteneurs vivent dans ce module ; les données spécifiques au
// client connecté sont isolées dans `customer/`.
//
// Ce fichier ne réexporte que des composants : les hooks, services et types
// sont importés directement depuis leurs dossiers (`./hooks`, `./types`,
// `./customer/hooks`, …) pour préserver le fast refresh.
import { useClientType } from '@/hooks'
import { CustomerLoyaltyPage } from './pages/CustomerLoyaltyPage'
import { EnterpriseFidelitePage } from './pages/EnterpriseFidelityPage'

export { ComptesFidelitePage } from './pages/ComptesFidelitePage'
export { MouvementsFidelitePage } from './pages/MouvementsFidelitePage'
export { ProgrammesFidelitePage } from './pages/ProgrammesFidelitePage'
export { CustomerLoyaltyPage } from './pages/CustomerLoyaltyPage'
export { EnterpriseFidelitePage } from './pages/EnterpriseFidelityPage'

export function FidelitePage() {
  const clientType = useClientType()
  return clientType === 'particulier' ? <CustomerLoyaltyPage /> : <EnterpriseFidelitePage />
}
