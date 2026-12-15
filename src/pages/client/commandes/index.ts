// Module Commandes — liste et détail communs à tous les espaces client.
//
// Le composant de liste reste paramétrable (`basePath`, `scopeToClient`) pour
// les usages historiques ; la page `CommandesPage` lit ces valeurs dans le
// registre des modules.
export { CommandesPage } from './CommandesPage'
export {
  CommandesListPage,
  CommandesListPage as EnterpriseCommandesPage,
  CommandeDetailPage,
  CommandeDetailPage as EnterpriseCommandeDetailPage,
} from './pages'
export type {
  Commande,
  CommandeActionCode,
  CommandeCreateValues,
  CommandeFilters,
  CommandeHistoriqueEntry,
  CommandeStatut,
  CommandeType,
  ModeReglementItem,
  Paginated,
  PaginatedCommandes,
  VehiculeReferentielItem,
  VehiculeResume,
} from './types'
