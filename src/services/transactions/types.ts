// Contrat du résumé transactionnel du client connecté (réponse de
// GET /clients/moi/transactions/). Les libellés `_display` sont fournis par
// le backend ; les champs restent tolérants (nullables) côté lecture.
export type MyTransactionStatut = 'PRE_AUTORISEE' | 'CONFIRMEE' | 'ANNULEE' | 'REGULARISEE'

export interface MyTransaction {
  id: string
  reference: string
  idempotency_key: string
  station: string
  station_display: string
  pompe: string
  pompe_display: string
  user: string | null
  user_username: string
  shift_user: string | null
  client: string | null
  client_display: string
  support: string | null
  support_numero: string
  vehicule: string | null
  vehicule_display: string
  conducteur: string | null
  conducteur_display: string
  immatriculation_relevee: string | null
  tag_qr_scanne: string | null
  type_carburant: number
  type_carburant_display: string
  volume_servi: string | null
  prix_unitaire: string | null
  devise: number
  devise_display: string
  montant_total: string | null
  mode_paiement: number | null
  mode_paiement_display: string
  statut: MyTransactionStatut
  statut_display: string
  transaction_origine: string | null
  transaction_origine_reference: string
  est_mode_degrade: boolean
  anomalie_detectee: boolean
  type_anomalie: string | null
  commentaire_anomalie: string | null
  date_transaction: string | null
  commentaire: string | null
  ip_address: string | null
  latitude: string | null
  longitude: string | null
  created_at: string
  updated_at: string
}

export interface MyTransactionTentative {
  id: string
  pompe: string
  pompe_display: string
  user: string | null
  user_username: string
  support: string | null
  support_numero: string
  date_tentative: string
  created_at: string
  updated_at: string
}

export interface TypeCarburant {
  id: number
  code: string
  description: string | null
}

// -----------------------------------------------------------------------------
// Filtres pris en charge par GET /clients/moi/transactions/.
// Cet endpoint n'expose ni statut, ni carburant, station, support, véhicule,
// bornes de date ou de montant : ces critères ne peuvent pas être envoyés.
// -----------------------------------------------------------------------------
export type TransactionOrdering =
  | 'reference'
  | '-reference'
  | 'date_transaction'
  | '-date_transaction'
  | 'montant_total'
  | '-montant_total'
  | 'created_at'
  | '-created_at'

export interface ClientTransactionsFilters {
  /** Terme transmis au paramètre `search` du backend. */
  search?: string
}

export interface Paginated<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

/** Référentiel minimal pour les listes déroulantes de filtres. */
export interface StationOption {
  id: string
  nom: string
  code_station: string
}

export interface SupportOption {
  id: string
  numero_unique: string
  type_support_display: string
}

export interface VehiculeOption {
  id: string
  immatriculation: string
  marque: string | null
  modele: string | null
}

export interface Devise {
  id: number
  code: string
  description: string | null
}
