// Module Historique : une seule entrée pour tous les profils.
//
// - entreprise / directeur financier : écritures de transactions et
//   justificatifs (vues comptables) ;
// - particulier : transactions et tickets d'assistance du client.
// Les deux vues vivent dans ce module ; le point d'entrée choisit celle de
// l'espace courant, les routes de détail restant distinctes.
import { useClientType } from '@/hooks'
import { HistoryListPage } from './pages/HistoryListPage'
import { EnterpriseTransactionsPage } from './pages/EnterpriseHistoryPage'

export {
  EnterpriseTransactionsPage,
  EnterpriseTransactionDetailPage,
} from './pages/EnterpriseHistoryPage'
export { HistoryListPage } from './pages/HistoryListPage'
export { TicketHistoryPanel } from './pages/TicketHistoryPanel'
export { ReceiptsPage } from './pages/ReceiptsPage'
export { CustomerTransactionDetailPage } from './pages/CustomerTransactionDetailPage'

export function HistoriquePage() {
  const clientType = useClientType()
  return clientType === 'particulier' ? <HistoryListPage /> : <EnterpriseTransactionsPage />
}
