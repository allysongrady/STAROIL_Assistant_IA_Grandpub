// Contrat données aligné sur le swagger (GET /api/v1/clients/profils-consommation/).
// Lecture seule dans l'espace client : les profils sont créés et configurés par STAR OIL.

export interface ProfilConsommation {
  id: string
  client: string
  client_display: string
  nom: string
  types_carburant_ids: number[]
  type_plafond: number | null
  type_plafond_display: string
  plafond_volume: string | null
  heure_debut_autorisee: string | null
  heure_fin_autorisee: string | null
  jours_autorises: string[]
  association_stricte: boolean
  necessite_otp: boolean
  est_actif: boolean
  created_at: string
  updated_at: string
}

export interface ProfilConsommationFilters {
  search?: string
  nom?: string
  est_actif?: boolean
  type_plafond?: number
  ordering?: string
  page?: number
  page_size?: number
}

export interface PaginatedProfils {
  count: number
  next: string | null
  previous: string | null
  results: ProfilConsommation[]
}