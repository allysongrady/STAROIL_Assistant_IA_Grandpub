// Types du module Fidélité particulier (client connecté).
//
// Endpoints :
//   GET  /clients/moi/fidelite/           résumé fidélité du client connecté
//   POST /clients/moi/fidelite/echanger/  échange de points contre un cadeau
//
// La forme exacte du résumé dépend du backend : le service normalise les
// variantes (solde/solde_points, mouvements/historique, …) vers ce contrat.

export interface FideliteProgramme {
  id: string
  nom: string
  description: string | null
}

export interface FideliteMouvement {
  id: string
  nb_points: number
  description: string | null
  created_at: string
}

export interface FideliteRecompense {
  id: string
  nom: string
  cout_points: number
  description: string | null
  /** Code d'icône lucide ou URL d'image (selon le backend). */
  visuel: string | null
}

export interface MyFidelite {
  solde_points: number
  points_cumules_total: number
  points_utilises_total: number
  programme: FideliteProgramme | null
  mouvements: FideliteMouvement[]
  recompenses: FideliteRecompense[]
}

export interface EchangeRecompensePayload {
  recompense_id: string
}
