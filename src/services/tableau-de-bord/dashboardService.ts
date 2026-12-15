// Tableau de bord du client connecté (particulier ET entreprise).
//
// Endpoints (token d'authentification, cloisonnés sur le client du jeton) :
//   GET /referentiel/clients/moi/dashboard/?periode=7j|30j   synthèse complète
//   GET /clients/moi/supports/                               cartes + tickets
//   GET /clients/moi/reclamations/                           tickets de réclamation
//
// `apiClient` préfixe déjà avec /api/v1 (voir config/env).
import { apiClient } from '@/lib'

export type DashboardPeriode = '7j' | '30j'

export interface RefCode {
  code: string
  description: string | null
}

export interface DashboardSerieJour {
  date: string
  montant: number
  volume: number
  transactions: number
}

export interface DashboardRepartitionCarburant {
  type_carburant_id: number | null
  carburant: string
  montant: number
  volume: number
  pourcentage: number
}

export interface DashboardStationTop {
  station_id: string
  nom: string
  montant: number
  transactions: number
}

export interface DashboardSynthese {
  montant_total: number
  nombre_transactions: number
  volume_total: number
  panier_moyen: number
  montant_moyen_par_jour: number
  meilleur_jour: { date: string; montant: number } | null
  stations_actives: { nombre: number; top: DashboardStationTop[] }
  repartition_carburant: DashboardRepartitionCarburant[]
  serie_journaliere: DashboardSerieJour[]
  aujourdhui: {
    montant: number
    transactions: number
    par_carte: Array<{ support_id: string | null; numero_masque: string; montant: number }>
  }
}

export interface DashboardPlafondCarte {
  support_id: string
  numero_masque: string | null
  vehicule: string | null
  fenetre: string
  plafond_montant: number | null
  consomme_montant: number
  disponible_montant: number | null
  plafond_volume: number | null
  consomme_volume: number
  disponible_volume: number | null
  pourcentage: number | null
  depasse: boolean
}

export interface MyDashboard {
  periode: { code: string; debut: string; fin: string; jours: number; fuseau: string }
  devise: string | null
  genere_le: string
  plafonds: {
    total_cartes_avec_plafond: number
    carte_la_plus_proche: DashboardPlafondCarte | null
    cartes: DashboardPlafondCarte[]
  }
  synthese: DashboardSynthese
  supports: { cartes_actives: number; tickets_actifs: number; solde_total_cartes: number }
  reclamations: { en_cours: number; terminees: number }
  flotte: { vehicules_actifs: number; conducteurs_actifs: number; affectations_actives: number }
  fidelite: { points_aujourdhui: number; points_periode: number; solde_points: number }
}

export interface MySupport {
  id: string
  type_support: RefCode | null
  numero: string | null
  numero_unique: string
  solde_montant: number | null
  solde_volume: number | null
  statut_support: RefCode | null
  est_personnalise: boolean
  vehicule: string | null
  vehicule_id: string | null
  profil: string | null
  date_emission: string | null
  date_expiration: string | null
  last_used_at: string | null
  est_expire: boolean
}

export interface MyReclamation {
  id: string
  reference: string
  description: string | null
  statut: RefCode | null
  type: RefCode | null
  categorie: RefCode | null
  montant_regularise: number | null
  date_ouverture: string | null
  date_cloture: string | null
  created_at: string
}

interface ListEnvelope<T> {
  results?: T[]
  count?: number
}

function unwrap<T>(data: T[] | ListEnvelope<T> | null | undefined): T[] {
  if (Array.isArray(data)) return data
  return data?.results ?? []
}

/** Synthèse du tableau de bord : série journalière, répartitions, plafonds, soldes. */
export async function getMyDashboard(periode: DashboardPeriode): Promise<MyDashboard> {
  const { data } = await apiClient.get<MyDashboard>('/referentiel/clients/moi/dashboard/', {
    params: { periode },
  })
  return data
}

/** Cartes carburant et tickets électroniques du client connecté. */
export async function listMySupports(): Promise<MySupport[]> {
  const { data } = await apiClient.get<MySupport[] | ListEnvelope<MySupport>>(
    '/clients/moi/supports/',
    { params: { no_pagination: true } },
  )
  return unwrap(data)
}

/** Réclamations (tickets) du client connecté. */
export async function listMyReclamations(): Promise<MyReclamation[]> {
  const { data } = await apiClient.get<MyReclamation[] | ListEnvelope<MyReclamation>>(
    '/clients/moi/reclamations/',
    { params: { no_pagination: true } },
  )
  return unwrap(data)
}
