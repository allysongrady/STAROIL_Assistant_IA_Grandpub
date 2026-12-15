import type { Paiement, ReferentielItem } from '../types'
import { formatAmountWithCurrency } from '@/utils'

/**
 * Délègue au formatage partagé `formatAmountWithCurrency` (déjà utilisé par le
 * module Commandes) : séparateur de milliers = espace, décimales = virgule,
 * 2 décimales, code devise après le montant (ex. `880 000,00 BIF`).
 */
export function formatPaiementMontant(
  value: number | null | undefined,
  devise?: string | null,
): string {
  if (value == null || !Number.isFinite(value)) return '—'
  return formatAmountWithCurrency(value, devise || 'BIF')
}

export function formatPaiementDate(value: string | null | undefined): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function shortRef(value: string | null | undefined): string {
  if (!value) return '—'
  const v = value.trim()
  if (v.length <= 12) return v
  return `${v.slice(0, 8)}…`
}

export function referentielLabel(item: ReferentielItem | undefined): string {
  if (!item) return ''
  return String(item.code ?? item.libelle ?? item.description ?? item.symbole ?? '').trim()
}

export function paiementStatutLabel(
  p: Paiement,
  refById?: Map<string, ReferentielItem>,
): string {
  const direct = p.statut_paiement_display || p.statut_paiement_code
  if (direct) return direct
  if (p.statut_paiement != null) {
    const fromRef = refById?.get(String(p.statut_paiement))
    const label = referentielLabel(fromRef)
    if (label) return label
  }
  return '—'
}

export function paiementModeLabel(
  p: Paiement,
  refById?: Map<string, ReferentielItem>,
): string {
  const direct = p.mode_paiement_display || p.mode_paiement_code
  if (direct) return direct
  if (p.mode_paiement != null) {
    const fromRef = refById?.get(String(p.mode_paiement))
    const label = referentielLabel(fromRef)
    if (label) return label
  }
  return '—'
}

export function paiementDeviseLabel(p: Paiement): string {
  // `devise` est un identifiant de référentiel, pas un code à afficher.
  return p.devise_display || p.devise_code || ''
}
