// Contrat données aligné sur le swagger (GET /api/v1/finance/comptes-fidelite/,
// /api/v1/finance/mouvements-fidelite/, /api/v1/finance/programmes-fidelite/ et
// /api/v1/core/types-mouvement-fidelite/).
// Lecture seule dans l'espace client Entreprise : les programmes sont configurés
// par STAR OIL, le client consulte ses comptes et ses mouvements de points.

export interface CompteFidelite {
  id: string
  client: string
  programme: string
  solde_points: number
  points_cumules_total: number
  points_utilises_total: number
  created_at: string
  updated_at: string
}

export interface MouvementFidelite {
  id: string
  compte: string
  transaction: string | null
  type_mouvement: number
  nb_points: number
  description: string | null
  created_at: string
  updated_at: string
}

export interface ProgrammeFidelite {
  id: string
  nom: string
  description: string | null
  regle_attribution: string | null
  ratio_points: string | null
  date_debut: string | null
  date_fin: string | null
  est_actif: boolean
  created_at: string
  updated_at: string
}

export interface TypeMouvementFidelite {
  id: number
  code: string
  description: string | null
  created_at: string
  updated_at: string
}

export interface CompteFideliteFilters {
  search?: string
  programme?: string
  solde_points_min?: number
  solde_points_max?: number
  ordering?: string
  page?: number
  page_size?: number
}

export interface MouvementFideliteFilters {
  search?: string
  type_mouvement?: number
  nb_points_min?: number
  nb_points_max?: number
  created_at_after?: string
  created_at_before?: string
  ordering?: string
  page?: number
  page_size?: number
}

export interface ProgrammeFideliteFilters {
  search?: string
  nom?: string
  est_actif?: boolean
  date_debut_after?: string
  date_debut_before?: string
  date_fin_after?: string
  date_fin_before?: string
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

export type PaginatedComptesFidelite = Paginated<CompteFidelite>
export type PaginatedMouvementsFidelite = Paginated<MouvementFidelite>
export type PaginatedProgrammesFidelite = Paginated<ProgrammeFidelite>
export type PaginatedTypesMouvementFidelite = Paginated<TypeMouvementFidelite>