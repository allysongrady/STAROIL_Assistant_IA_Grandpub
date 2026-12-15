// Transactions du client connecté — page unique pour tous les espaces.
//
// Données : GET /api/v1/ventes/transactions/?client=… (endpoint back-office),
// filtres et pagination appliqués par le serveur.
//
// Les seules différences entreprise / particulier (action principale, route de
// détail) viennent du registre des modules : aucun chemin n'est écrit ici.
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { useClientPaths } from '@/hooks'
import { ClientTransactionsView } from './ClientTransactionsView'

export function TransactionsPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const paths = useClientPaths()
  const variation = paths.moduleVariation('transactions')
  const listPath = paths.transactions ?? paths.dashboard

  const primaryAction = useMemo(() => {
    if (variation.primaryAction === 'paiement') {
      return {
        label: t('clientNav.particulier.paiement'),
        onClick: () => navigate(paths.paiement ?? paths.dashboard),
      }
    }

    if (variation.primaryAction === 'nouvelle-commande') {
      return {
        label: t('commandes.newTitle'),
        onClick: () => navigate(paths.commandes ?? paths.dashboard),
      }
    }

    return undefined
  }, [variation.primaryAction, navigate, paths, t])

  return (
    <ClientTransactionsView
      title={t('transactions.title')}
      subtitle={t('transactions.description')}
      onOpenTransaction={(id) => navigate(`${listPath}/${id}`)}
      primaryAction={primaryAction}
    />
  )
}
