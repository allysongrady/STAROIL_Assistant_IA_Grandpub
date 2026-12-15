// Liste des commandes — page unique pour tous les espaces client.
//
// Le composant de liste accepte déjà un `basePath` et un périmètre ; la seule
// différence entreprise / particulier (restriction au client connecté) vient du
// registre des modules. Aucun chemin n'est écrit ici.
import { useClientPaths } from '@/hooks'
import { CommandesListPage } from './pages/CommandesListPage'

export function CommandesPage() {
  const paths = useClientPaths()
  const variation = paths.moduleVariation('commandes')

  return (
    <CommandesListPage
      basePath={paths.commandes ?? paths.dashboard}
      scopeToClient={variation.scopeToClient ?? false}
    />
  )
}
