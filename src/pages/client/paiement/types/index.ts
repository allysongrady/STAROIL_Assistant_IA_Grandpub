// Contrat données du module PAIEMENTS (GET /api/v1/finance/paiements/).
export interface Paiement {
  id: string
  reference: string | null
  transaction: string | null
  commande: string | null
  mode_paiement: number | string | null
  mode_paiement_display?: string | null
  mode_paiement_code?: string | null
  devise: number | string | null
  devise_display?: string | null
  devise_code?: string | null
  montant: number | null
  carte_quatre_derniers_chiffres: string | null
  telephone_payeur: string | null
  montant_recu: number | null
  monnaie_rendue: number | null
  date_echeance: string | null
  preuve_paiement: string | null
  statut_paiement: number | string | null
  statut_paiement_display?: string | null
  statut_paiement_code?: string | null
  fournisseur_paiement: string | null
  reference_externe: string | null
  idempotency_key: string | null
  motif_echec: string | null
  date_initiation: string | null
  date_confirmation: string | null
  created_at: string | null
  updated_at: string | null
}

export interface PaiementFilters {
  commande?: string
  transaction?: string
  mode_paiement?: string | number
  statut_paiement?: string | number
  devise?: string | number
  reference?: string
  reference_externe?: string
  fournisseur_paiement?: string
  montant_min?: number | string
  montant_max?: number | string
  date_initiation_after?: string
  date_initiation_before?: string
  date_confirmation_after?: string
  date_confirmation_before?: string
  search?: string
  ordering?: string
  page?: number
  page_size?: number
}

export interface Paginated<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

export type PaginatedPaiements = Paginated<Paiement>

export interface ReferentielItem {
  id: number
  code?: string | null
  libelle?: string | null
  description?: string | null
  symbole?: string | null
}
