// Contrat données aligné sur GET/POST /api/v1/referentiel/clients/moi/conducteurs/.

export interface Conducteur {
  id: string
  client: string
  client_display: string
  nom: string
  prenom: string | null
  telephone: string | null
  email: string | null
  numero_permis: string | null
  vehicule: string | null
  vehicule_display?: string | null
  est_actif: boolean
  created_at: string
  updated_at: string
}

// Le client n'est jamais choisi dans l'espace client : il est déduit du compte connecté.
export interface ConducteurFormValues {
  nom: string
  prenom: string | null
  telephone: string | null
  email: string | null
  numero_permis: string | null
  vehicule: string | null
  est_actif: boolean
}

export interface ConducteurFilters {
  no_pagination?: boolean
  search?: string
  est_actif?: boolean
  nom?: string
  prenom?: string
  email?: string
  telephone?: string
  ordering?: string
  page?: number
  page_size?: number
}

export interface PaginatedConducteurs {
  count: number
  next: string | null
  previous: string | null
  results: Conducteur[]
}

export const emptyConducteurForm: ConducteurFormValues = {
  nom: '',
  prenom: null,
  telephone: null,
  email: null,
  numero_permis: null,
  vehicule: null,
  est_actif: true,
}
