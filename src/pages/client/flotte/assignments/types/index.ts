// Contrat données aligné sur GET/POST /api/v1/referentiel/clients/moi/affectations/.

export interface AffectationConducteur {
  id: number
  conducteur: string
  conducteur_display: string
  vehicule: string
  vehicule_display: string
  date_debut: string | null
  date_fin: string | null
  est_principal: boolean
  created_at: string
  updated_at: string
}

export interface AffectationFormValues {
  conducteur: string
  vehicule: string
  date_debut: string | null
  date_fin: string | null
  est_principal: boolean
}

export interface ConducteurRef {
  id: string
  label: string
}

export interface VehiculeRef {
  id: string
  label: string
}

export interface AffectationFilters {
  /** Client propriétaire (forcé par le service sur le client connecté). */
  client?: string
  search?: string
  conducteur?: string
  vehicule?: string
  est_principal?: boolean
  date_debut_after?: string
  date_debut_before?: string
  ordering?: string
  page?: number
  page_size?: number
}

export interface PaginatedAffectations {
  count: number
  next: string | null
  previous: string | null
  results: AffectationConducteur[]
}

export const emptyAffectationForm: AffectationFormValues = {
  conducteur: '',
  vehicule: '',
  date_debut: null,
  date_fin: null,
  est_principal: false,
}