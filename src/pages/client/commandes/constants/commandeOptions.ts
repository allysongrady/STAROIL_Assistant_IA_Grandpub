// Listes à valeurs entières du formulaire et de la liste de commandes
// (payload POST /api/v1/clients/commandes/).
//
// - type_commande : chargé depuis GET /api/v1/core/types-commande/
//   (voir services listTypesCommande + hook useTypesCommande).
// - mode_paiement : chargé depuis GET /api/v1/core/modes-paiement/
//   (voir services listModesPaiement + hook useModesPaiement).
// - statut_commande : optionnel côté Back (POST /clients/commandes/ n'exige
//   que type_commande). Le Front n'envoie aucune valeur : le serveur applique
//   son statut initial. Un override manuel reste possible via
//   STATUT_COMMANDE_INITIAL ci-dessous.

export interface CommandeIntOption {
  value: number
  label: string
}

// TODO(API): statuts connus de GET /api/v1/core/statuts-commande/.
// Remplissage manuel de secours si le référentiel est injoignable.
// Exemple : [{ value: 1, label: 'Brouillon' }, ...].
// En fonctionnement normal les libellés viennent du référentiel API
// (description affichée, identifiant entier envoyé).
export const STATUT_COMMANDE_OPTIONS: CommandeIntOption[] = []

// Statut initial envoyé à la création. null = non envoyé : le Back applique
// alors son propre statut par défaut (comportement observé sur les données
// existantes, toutes en statut 1). Renseigner un entier ici pour forcer une
// valeur précise sans passer par le référentiel.
export const STATUT_COMMANDE_INITIAL: number | null = null

/** Libellé affiché pour un référentiel : description, sinon code. */
export function referentielLabel(item: { code: string; description?: string | null }): string {
  return item.description && item.description.trim() !== '' ? item.description : item.code
}

/**
 * Libellé d'un STATUT du référentiel : le `code` prime sur la `description`
 * (contrairement aux types et modes de paiement). Repli sur la description
 * seulement si le code est vide.
 */
export function statutRefLabel(item: { code: string; description?: string | null }): string {
  const description = item.description?.trim() ?? ''
  return description || item.code?.trim() || ''
}

// TODO(API): identifiants entiers des modes de paiement qui exigent une
// référence de paiement (ex. virement, mobile money). Introuvable dans
// le front. Tant que cette liste est vide, le champ reference_paiement
// n'est jamais affiché.
export const MODES_PAIEMENT_EXIGEANT_REFERENCE: number[] = []

/** Libellé d'un statut entier : référentiel d'abord, repli sur l'identifiant. */
export function statutCommandeLabel(
  statut: number | null | undefined,
  options: ReadonlyArray<CommandeIntOption> = STATUT_COMMANDE_OPTIONS,
): string {
  if (statut === null || statut === undefined) return '—'
  return options.find((option) => option.value === statut)?.label ?? String(statut)
}

/** Libellé d'un mode de paiement entier issu du référentiel API. */
export function modePaiementLabel(
  mode: number | null | undefined,
  options: ReadonlyArray<{ value: number; label: string }>,
): string {
  if (mode === null || mode === undefined) return '—'
  return options.find((option) => option.value === mode)?.label ?? String(mode)
}

/** Libellé d'un type de commande entier issu du référentiel API. */
export function typeCommandeLabel(
  type: number | null | undefined,
  options: ReadonlyArray<{ value: number; label: string }>,
): string {
  if (type === null || type === undefined) return '—'
  return options.find((option) => option.value === type)?.label ?? String(type)
}

/** Code d'une devise entière : référentiel d'abord, repli vide. */
export function deviseLabel(
  devise: number | null | undefined,
  options: ReadonlyArray<{ value: number; label: string }>,
): string {
  if (devise === null || devise === undefined) return ''
  return options.find((option) => option.value === devise)?.label ?? ''
}
