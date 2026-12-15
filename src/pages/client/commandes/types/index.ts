// Contrat données du module COMMANDES côté client connecté (Espace Client).
//
// Aligné sur la spécification Backend (source de vérité) :
//   GET  /api/v1/clients/moi/commandes/?statut=SOUMISE&type=CARTES
//   GET  /api/v1/clients/moi/commandes/{id}/
//   GET  /api/v1/clients/moi/commandes/{id}/historique/
//   POST /api/v1/clients/moi/commandes/
//
// Règles métier :
//   - le client propriétaire est TOUJOURS résolu depuis le jeton JWT, jamais
//     envoyé par le Front ;
//   - le Front ne code JAMAIS la logique des statuts : il n'affiche que les
//     boutons présents dans `actions_possibles`.

/** Cycle de vie d'une commande. */
export type CommandeStatut =
  | 'BROUILLON'
  | 'EN_ATTENTE'
  | 'SOUMISE'
  | 'VALIDEE'
  | 'REGLEE'
  | 'LIVREE'
  | 'REJETEE'
  | 'ANNULEE'

/** Nature de la commande. */
export type CommandeType = 'CARTES' | 'TICKETS' | 'RECHARGE'

/**
 * Codes d'action renvoyés par le Back dans `actions_possibles`.
 * Le Front se contente de les traduire en boutons.
 */
export type CommandeActionCode =
  | 'SOUMETTRE'
  | 'MODIFIER'
  | 'SUPPRIMER'
  | 'ANNULER'
  | 'RECOMMENCER'

/** Véhicule résumé tel qu'attaché à une commande. */
export interface VehiculeResume {
  id: string
  immatriculation: string
  marque?: string | null
  modele?: string | null
}

/** Détails transactionnels facultativement renvoyés avec une commande de tickets. */
export interface CommandeTicketDetails {
  numero: string | null
  date: string | null
  station: string | null
  adresse_station: string | null
  pompe: string | null
  pompiste: string | null
  client: string | null
  carte: string | null
  immatriculation: string | null
  carburant: string | null
  quantite: number | null
  prix_unitaire: number | null
  total: number | null
  devise: string | null
  mode_paiement: string | null
  solde_avant: number | null
  solde_apres: number | null
  points_gagnes: number | null
}

export interface Commande {
  id: string
  reference: string
  statut: CommandeStatut
  statut_display: string
  /** Code exact du statut du référentiel (ex. EN_ATTENTE), s'il est fourni. */
  statut_code?: string | null
  type: CommandeType
  type_display: string
  montant: number | null
  quantite: number | null
  mode_reglement: number | string | null
  mode_reglement_display: string
  vehicule: VehiculeResume | null
  commentaire: string | null
  /** Motif communiqué par STAR OIL lorsqu'une commande est rejetée. */
  motif_rejet: string | null
  date_commande: string | null
  created_at: string
  updated_at: string
  /**
   * Actions autorisées par le Back pour CETTE commande et CET utilisateur.
   * Le Front n'affiche QUE ces actions.
   */
  actions_possibles: CommandeActionCode[]
  // ---------------------------------------------------------------------------
  // Champs du modèle entier (payload POST /api/v1/clients/commandes/).
  // Renseignés quand le Back renvoie ce modèle, sinon null.
  // ---------------------------------------------------------------------------
  /** Identifiant du client propriétaire (utilisateur connecté). */
  client?: string | null
  /** Référence de paiement saisie par le client. */
  reference_paiement?: string | null
  /** Type de commande (entier, cf. GET /core/types-commande/). */
  type_commande?: number | null
  /** Mode de paiement (entier, cf. constantes commandeOptions). */
  mode_paiement?: number | null
  /** Type de carburant (entier, cf. GET /api/v1/core/types-carburant/). */
  type_carburant?: number | null
  /** Libellé du type de carburant renvoyé par le Back, s'il est fourni. */
  type_carburant_display?: string | null
  /** Volume estimé en litres. */
  volume_estime?: number | null
  /** Devise du montant (entier, cf. GET /core/devises/). */
  devise?: number | null
  /** Libellé de la devise fourni par le Back, si présent. */
  devise_display?: string | null
  /** Statut de commande (entier, cf. constantes commandeOptions). */
  statut_commande?: number | null
  /** Détails de transaction joints par l'API pour les commandes de tickets. */
  ticket_details?: CommandeTicketDetails | null
  /** Validateur de la commande. */
  validee_par?: string | null
  validee_par_username?: string | null
}

/** Évènement de suivi renvoyé par GET /commandes/{id}/historique/. */
export interface CommandeHistoriqueEntry {
  id: string
  statut: CommandeStatut | null
  statut_display: string
  action: string | null
  action_display: string
  commentaire: string | null
  utilisateur: string | null
  date: string
}

export interface CommandeFilters {
  statut?: CommandeStatut
  type?: CommandeType
  /**
   * Restreint la liste aux commandes d'un client (`?client=ID`).
   * Utilisé par l'espace particulier pour ne remonter que ses propres
   * commandes ; l'espace entreprise conserve son périmètre par défaut.
   */
  client?: string
  page?: number
  page_size?: number
}

/** Payload strict de POST /api/v1/clients/commandes/. */
export interface CommandeCreateValues {
  /** Client propriétaire = utilisateur connecté (jamais saisi). */
  client: string
  /** Type de commande (entier, cf. GET /core/types-commande/). */
  type_commande: number
  /** Montant décimal sérialisé en chaîne (null = non renseigné). */
  montant_total: string | null
  /** Ticket-specific fields used by the individual order form. */
  quantite?: number | null
  validite_jours?: number | null
  /** Mode de paiement (entier, cf. constantes commandeOptions). */
  // mode_paiement: number
  /**
   * Devise du montant (entier, cf. GET /core/devises/).
   * Nom de champ tel que l'exige le Back : `devise_id`.
   */
  devise_id: number
  /**
   * Statut initial (entier, cf. constantes commandeOptions).
   * Optionnel côté Back : quand null, la clé n'est PAS envoyée et le serveur
   * applique son statut par défaut.
   */
  statut_commande: number | null
  /** Référence de paiement (null sauf si le mode l'exige). */
  reference_paiement: string | null
  /** Date du jour au format ISO (générée à l'envoi). */
  date_commande: string
  /** Type de carburant (entier, cf. GET /api/v1/core/types-carburant/). */
  type_carburant?: number | null
  /** Volume estimé en litres (montant / prix_unité du type de carburant). */
  volume_estime?: number | null
}

/** Type de commande du référentiel (GET /api/v1/core/types-commande/). */
export interface TypeCommandeRef {
  id: number
  code: string
  description?: string | null
}

/** Mode de paiement du référentiel (GET /api/v1/core/modes-paiement/). */
export interface ModePaiementRef {
  id: number
  code: string
  description?: string | null
}

/** Devise du référentiel (GET /api/v1/core/devises/). */
export interface DeviseRef {
  id: number
  symbole: string
  code?: string | null
  description?: string | null
}

/** Statut de commande du référentiel (GET /api/v1/core/statuts-commande/). */
export interface StatutCommandeRef {
  id: number
  code: string
  description?: string | null
}

/** Véhicule sélectionnable (GET /api/v1/referentiel/clients/moi/vehicules/). */
export interface VehiculeReferentielItem {
  id: string
  immatriculation: string
  marque: string | null
  modele: string | null
}

/** Mode de règlement sélectionnable (GET /api/v1/referentiel/modes-reglement/). */
export interface ModeReglementItem {
  id: number | string
  libelle: string
}

export interface Paginated<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

export type PaginatedCommandes = Paginated<Commande>
