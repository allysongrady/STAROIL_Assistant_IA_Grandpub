// Détail d'une transaction du client connecté — vue unique.
//
// Données : GET /api/v1/ventes/transactions/{id}/ et justificatif PDF via
// GET /api/v1/clients/moi/transactions/{id}/justificatif/. Le retour pointe
// vers la liste de l'espace courant (registre des modules).
import { useClientPaths } from '@/hooks'
import { ClientTransactionDetailView } from './ClientTransactionDetailView'

export function TransactionDetailPage() {
  const paths = useClientPaths()

  return (
    <ClientTransactionDetailView backTo={paths.transactions ?? paths.dashboard} />
  )
}
