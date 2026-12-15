// Contrat données de la flotte, partagé par tous les profils client.
//
// Les champs `profil` et `dotation_volume` n'existent que pour les comptes
// entreprise : ils sont optionnels ici et affichés selon la variation
// `features.profiles` du module `flotte` (voir CLIENT_MODULES).

export interface Vehicule {
  id: string
  client: string
  client_display: string
  immatriculation: string
  marque: string | null
  modele: string | null
  tag_qr: string | null
  annee_fabrication: number | null
  type_carburant: number | null
  type_carburant_display: string
  /** Entreprise uniquement. */
  profil?: string | null
  /** Entreprise uniquement. */
  profil_display?: string
  /** Entreprise uniquement. */
  dotation_volume?: string | null
  est_actif: boolean
  created_at: string
  updated_at: string
}

// Le client n'est jamais choisi dans l'espace client : il est déduit du compte connecté.
export interface VehiculeFormValues {
  immatriculation: string
  marque: string | null
  modele: string | null
  tag_qr: string | null
  annee_fabrication: number | null
  type_carburant: number | null
  /** Entreprise uniquement : absent = champ non envoyé à l'API. */
  profil?: string | null
  /** Entreprise uniquement : absent = champ non envoyé à l'API. */
  dotation_volume?: string | null
  est_actif: boolean
}

export interface TypeCarburant {
  id: number
  code: string
  description: string | null
}

export interface ProfilConsommation {
  id: string
  client: string
  client_display: string
  nom: string
  est_actif: boolean
}

export interface VehiculeFilters {
  search?: string
  est_actif?: boolean
  type_carburant?: number | null
  profil?: string | null
  ordering?: string
  page?: number
  page_size?: number
}

export interface PaginatedVehicules {
  count: number
  next: string | null
  previous: string | null
  results: Vehicule[]
}

export const emptyVehiculeForm: VehiculeFormValues = {
  immatriculation: '',
  marque: null,
  modele: null,
  tag_qr: null,
  annee_fabrication: null,
  type_carburant: null,
  est_actif: true,
}
