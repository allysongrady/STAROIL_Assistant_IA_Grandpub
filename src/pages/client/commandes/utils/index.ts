// Helpers purs du module COMMANDES (hors composants) : formatage et accès aux
// champs dérivés. Isolés ici pour respecter la règle react-refresh.
import type { Commande } from '../types'
import { formatAmountWithCurrency } from '@/utils'

/**
 * Formate un montant sans devise codée en dur : le symbole n'est ajouté que
 * s'il est fourni (issu du référentiel devises ou de la réponse Back).
 */
export function formatCommandeMontant(
  montant: number | null,
  devise?: string | null,
): string {
  if (montant === null || !Number.isFinite(montant)) return '—'
  return formatAmountWithCurrency(montant, devise || 'BIF')
}

export function commandeVehiculeLabel(commande: Commande): string | null {
  const immatriculation = commande.vehicule?.immatriculation?.trim()
  return immatriculation ? immatriculation : null
}

/** Ne montre jamais l'identifiant technique UUID comme une référence métier. */
export function commandeReferenceLabel(reference?: string | null): string | null {
  const value = reference?.trim()
  if (!value || /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)) {
    return null
  }
  return value
}
