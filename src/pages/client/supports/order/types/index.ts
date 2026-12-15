export interface Commande {
  id: string
  client: string
  client_display: string
  type_commande: number
  type_commande_display: string
  montant_total: string | null
  devise?: number | null
  mode_paiement: number | null
  mode_paiement_display: string
  statut_commande: number
  statut_commande_display: string
  reference_paiement: string | null
  validee_par: string | null
  validee_par_username: string | null
  date_commande: string | null
  date_livraison?: string | null
  date_reglement?: string | null
  numero_carte?: string | null
  type_carburant?: number | null
  immatriculation?: string | null
  qr_code_data?: string | null
  qr_code_image?: string | null
  qr_code?: string | null
  created_at: string
  updated_at: string
}

export type CommandeFormValues = Omit<
  Commande,
  | 'id'
  | 'client_display'
  | 'type_commande_display'
  | 'mode_paiement_display'
  | 'statut_commande_display'
  | 'validee_par'
  | 'validee_par_username'
  | 'date_livraison'
  | 'date_reglement'
  | 'numero_carte'
  | 'type_carburant'
  | 'immatriculation'
  | 'qr_code_data'
  | 'qr_code_image'
  | 'qr_code'
  | 'created_at'
  | 'updated_at'
>

export interface LigneCommande {
  id: string
  commande: string
  commande_display: string
  support: string
  support_numero: string
  montant: string | null
  volume: string | null
  description: string | null
  created_at: string
  updated_at: string
}

export type LigneCommandeFormValues = Omit<
  LigneCommande,
  'id' | 'commande_display' | 'support_numero' | 'created_at' | 'updated_at'
>

export interface TraitementCommande {
  id: number
  commande: string
  commande_display: string
  user: string | null
  user_username: string
  statut: number
  statut_display: string
  commentaire: string | null
  date_traitement: string | null
  created_at: string
}

export type TraitementCommandeFormValues = Omit<
  TraitementCommande,
  'id' | 'commande_display' | 'user_username' | 'statut_display' | 'created_at'
>

/** Client sélectionnable dans le formulaire de commande (GET /api/v1/referentiel/clients/). */
export interface ClientRef {
  id: string
  raison_sociale: string
}

/** Support sélectionnable dans le formulaire de ligne (GET /api/v1/ventes/supports/). */
export interface SupportRef {
  id: string
  numero_unique: string
}
