// Type de client de la session courante.
//
// Le type vient du backend (`AuthUser.type`, résolu depuis
// `client.type_client`) et jamais d'un choix local. `null` signifie « pas de
// client rattaché » (back-office) ou « session inconnue » : dans ce cas aucune
// page client n'est autorisée.
import { useClientSpace } from './useClientSpace'
import type { AccountType } from '@/types'

/** Type de client de la session : `entreprise`, `particulier`, ou `null`. */
export function useClientType(): AccountType | null {
  return useClientSpace()
}
