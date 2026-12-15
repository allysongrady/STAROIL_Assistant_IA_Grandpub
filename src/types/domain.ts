// Domain types shared across the application (mock data model).
export type ID = string

export type PaymentMethod = 'carte' | 'ticket' | 'wave' | 'orange-money' | 'especes'

export interface Station {
  id: string
  name: string
  city: string
  address: string
  phone: string
  hours: string
  openNow: boolean
  services: PaymentMethod[]
  lat: number
  lng: number
  /** Référence réseau (ex. STA-E5990121). Absente des mocks. */
  code?: string
  /** Email de contact de la station. Absent des mocks. */
  email?: string
  /** Station activée côté réseau. Absent des mocks (= inconnu). */
  isActive?: boolean
  /** Mode dégradé signalé par le réseau. Absent des mocks (= inconnu). */
  degradedMode?: boolean
  /** Aménagements (ex. boutique, lavage, gaz). Absents des mocks. */
  amenities?: string[]
  /** Carburants proposés (ex. essence, diesel). Absent des mocks. */
  fuels?: string[]
}

export type CardOperationType =
  | 'recharge'
  | 'achat'
  | 'transfert_entrant'
  | 'transfert_sortant'
  | 'blocage'
  | 'deblocage'

export interface CardOperation {
  id: string
  date: string
  type: CardOperationType
  amount: number
  description: string
}

export interface LoyaltyEntry {
  id: string
  date: string
  points: number
  label: string
}

export interface Reward {
  id: string
  name: string
  cost: number
  description: string
  icon: string
}

export interface Campaign {
  id: string
  title: string
  description: string
  startDate: string
  endDate: string
}

export type NotificationType = 'recharge' | 'card' | 'anomaly' | 'claim' | 'campaign'

export interface AppNotification {
  id: string
  type: string
  statusCode?: string
  title: string
  message: string
  date: string
  read: boolean
}

export type UserRole =
  | 'ADMIN'
  | 'GESTIONNAIRE'
  | 'LECTURE'
  | 'GESTIONNAIRE_FLOTTE'
  | 'DIRECTEUR_FINANCE'

export interface AppUser {
  id: string
  client_id: string
  nom: string
  prenom: string
  email: string
  telephone: string
  login: string
  role: UserRole
  est_actif: boolean
  last_login_at: string | null
  created_at: string
  updated_at: string
}

export type ClaimStatus = 'ouverte' | 'en_cours' | 'resolue' | 'rejetee'

export type ClaimType = 'transaction_contestee' | 'carte_non_recue' | 'erreur_solde' | 'autre'

export interface ClaimMessage {
  id: string
  author: 'client' | 'support'
  message: string
  date: string
}

export interface Claim {
  id: string
  reference: string
  type: ClaimType
  object: string
  description: string
  status: ClaimStatus
  date: string
  transactionId?: string
  messages: ClaimMessage[]
}

export type NewsCategory = 'promotions' | 'fidelite' | 'reseau' | 'entreprise'

export interface NewsArticle {
  id: string
  title: string
  category: NewsCategory
  date: string
  excerpt: string
  content: string
}

export type AccountType = 'particulier' | 'entreprise'

export interface UserProfile {
  id: string
  firstName: string
  lastName: string
  email: string
  phone: string
  clientId?: string | null
  clientDisplay?: string | null
  /** URL of the profile picture persisted on the backend (null when unset). */
  photo?: string | null
  type: AccountType
  company?: string
  balance: number
  loyaltyPoints: number
}

// Alias used by the auth module for the RBAC user shape.
export type User = UserProfile

export interface KeyFigure {
  label: string
  value: string
}

export interface Testimonial {
  name: string
  role: string
  content: string
}

// =============================================================================
// STAR ENERGY v6 shared schema — client domain (clients, conducteurs, véhicules)
// =============================================================================

/** Generic result envelope used by every paginated endpoint. */
export interface PagedResult<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
}

/** Query params shared by list endpoints: `page`, `page_size`, `search`, `sort`, `no_pagination`. */
export interface ListParams {
  page?: number
  page_size?: number
  search?: string
  sort?: string
  no_pagination?: boolean
}

/** Reference/nomenclature row (types_client, modes_paiement, types_carburant, …). */
export interface ReferenceItem {
  id: number
  code: string
  description?: string | null
  created_at: string
  updated_at: string
}

/** clients — Fiche maître d'un compte client. */
export interface Client {
  id: string
  type_client_id: number
  raison_sociale: string
  numero_nif?: string | null
  adresse?: string | null
  telephone: string
  email?: string | null
  contact_nom?: string | null
  contact_telephone?: string | null
  contact_email?: string | null
  est_actif: boolean
  created_at: string
  updated_at: string
  created_by?: number | null
}

/** conducteurs — Personnes habilitées rattachées à un client. */
export interface Conducteur {
  id: string
  client_id: string
  nom: string
  prenom: string
  telephone: string
  email?: string | null
  numero_permis?: string | null
  pin_hash?: string | null
  est_actif: boolean
  created_at: string
  updated_at: string
}

/** vehicules — Parc roulant d'un client. */
export interface Vehicule {
  id: string
  client_id: string
  immatriculation: string
  marque?: string | null
  modele?: string | null
  tag_qr: string
  annee_fabrication?: number | null
  type_carburant_id?: number | null
  profil_id?: string | null
  dotation_volume?: number | null
  est_actif: boolean
  created_at: string
  updated_at: string
}

/** profils_consommation — Règles de consommation d'un client. */
export interface ProfilConsommation {
  id: string
  client_id: string
  nom: string
  types_carburant_ids: number[]
  type_plafond_id?: number | null
  plafond_volume?: number | null
  heure_debut_autorisee?: string | null
  heure_fin_autorisee?: string | null
  jours_autorises: number[]
  association_stricte: boolean
  necessite_otp: boolean
  est_actif: boolean
  created_at: string
  updated_at: string
}

/** supports — Moyen de paiement (carte, ticket) détenu par un client. */
export interface Support {
  id: string
  client_id: string
  type_support_id: number
  numero_unique: string
  qr_code_data?: string | null
  pin_hash?: string | null
  solde_montant: number
  solde_volume?: number | null
  vehicule_id?: string | null
  profil_consommation_id?: string | null
  statut_support_id: number
  date_emission: string
  date_expiration?: string | null
  last_used_at?: string | null
  nb_tentatives_pin: number
  date_blocage?: string | null
  motif_blocage?: string | null
  est_personnalise: boolean
  beneficiaire_nom?: string | null
  beneficiaire_telephone?: string | null
  created_at: string
  updated_at: string
}

/** affectations_conducteur — Liaison temporelle conducteur ↔ véhicule. */
export interface AffectationConducteur {
  id: number
  conducteur_id: string
  vehicule_id: string
  date_debut: string
  date_fin?: string | null
  est_principal: boolean
  created_at: string
  updated_at: string
}

/** transactions — Opération de carburant passée à la pompe. */
export interface Transaction {
  id: string
  client_id: string
  station_name: string
  pump: string
  type_support_id: number
  numero_support?: string | null
  type_carburant_id: number
  volume: number
  montant: number
  statut_transaction_id: number
  degraded: boolean
  created_at: string
}
