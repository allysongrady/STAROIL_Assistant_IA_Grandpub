export interface VueConsommationVehicule {
  vehicule_id: string
  immatriculation: string
  marque: string
  modele: string
  client_id: string
  nom_client: string
  nb_transactions: number
  volume_total: string
  montant_total: string
  premiere_transaction: string
  derniere_transaction: string
}

export interface PaginatedList<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

/** Client ciblé par le filtre de la vue consommation (GET /api/v1/referentiel/clients/). */
export interface ClientOption {
  id: string
  raison_sociale: string
}