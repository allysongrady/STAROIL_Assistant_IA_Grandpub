// Constantes du module commandes — mêmes règles que le back-office :
// le type et le statut sont des données de référentiel, jamais codées en dur.

/** Sous-ensemble du référentiel `TypeCommande` nécessaire à la résolution. */
export interface CommandeTypeRef {
  code?: string | null
  description?: string | null
}

export type CommandeTypeKey = 'carte' | 'carburant' | 'ticket' | 'generique'

/**
 * Normalise un libellé de type de commande : accents supprimés, casse et
 * séparateurs harmonisés.
 */
export function normalizeCommandeTypeText(value: string | null | undefined): string {
  return (value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toUpperCase()
    .replace(/[\s_-]+/g, ' ')
}

/** Famille de commande déduite du code + description du référentiel. */
export function resolveCommandeTypeKey(type: CommandeTypeRef | undefined | null): CommandeTypeKey {
  if (!type) return 'generique'
  const text = normalizeCommandeTypeText(`${type.code ?? ''} ${type.description ?? ''}`)
  if (text.includes('CARBURANT')) return 'carburant'
  if (text.includes('TICKET')) return 'ticket'
  if (text.includes('CARTE')) return 'carte'
  return 'generique'
}

// Normalise un code de statut : `statut_commande_display` peut porter le code
// brut (« REGLEE ») ou un libellé (« Réglée »), avec casse et accents variables.
export function normalizeCommandeStatutCode(value: string | null | undefined): string {
  return (value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, '_')
}
