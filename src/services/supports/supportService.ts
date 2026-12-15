// Supports du client connecté via les endpoints back-office.
//
//   GET /clients/supports/              liste (cloisonnée au client du jeton)
//   GET /clients/supports/{id}/         détail
//   GET /clients/supports/{id}/qr-code/ QR statique du support
//   GET /core/types-support/            types (CARTE, TICKET_ELECTRONIQUE…)
//   GET /core/statuts-support/          statuts (ACTIF, BLOQUE…)
//
// `apiClient` préfixe déjà avec /api/v1.
import { apiClient } from '@/lib'

/** Support tel que renvoyé par GET /clients/supports/ (back-office). */
export interface BackofficeSupport {
  id: string
  commande?: string | null
  client: string
  client_display: string
  type_support: number
  type_support_display: string
  numero_unique: string
  numero_carte?: string | null
  qr_code_data: string | null
  solde_montant: string | null
  solde_volume: string | null
  vehicule: string | null
  vehicule_display: string | null
  profil_consommation: string | null
  profil_consommation_display: string | null
  statut_support: number
  statut_support_display: string
  date_emission: string | null
  date_expiration: string | null
  date_blocage: string | null
  motif_blocage: string | null
  est_personnalise: boolean
  last_used_at: string | null
  nb_tentatives_pin: number
  created_at: string
  updated_at: string
}

export interface TypeSupportRef {
  id: number
  code: string
  description: string | null
}

export interface StatutSupportRef {
  id: number
  code: string
  description: string | null
  couleur?: string | null
}

interface ListEnvelope<T> {
  results?: T[]
  count?: number
}

function unwrap<T>(data: T[] | ListEnvelope<T> | null | undefined): T[] {
  if (Array.isArray(data)) return data
  return data?.results ?? []
}

/** Supports du client connecté (cartes + tickets électroniques). */
export async function listClientSupports(): Promise<BackofficeSupport[]> {
  const { data } = await apiClient.get<
    BackofficeSupport[] | ListEnvelope<BackofficeSupport>
  >('/clients/supports/', { params: { no_pagination: true } })
  return unwrap(data)
}

/** Support associé à une commande, utilisé pour afficher son QR à l'ouverture de la carte. */
export async function getClientSupportByCommande(
  commandeId: string,
): Promise<BackofficeSupport | null> {
  const { data } = await apiClient.get<
    BackofficeSupport[] | ListEnvelope<BackofficeSupport>
  >('/clients/supports/', {
    params: { commande: commandeId, no_pagination: true },
  })
  return unwrap(data)[0] ?? null
}

export async function getClientSupport(id: string): Promise<BackofficeSupport> {
  const { data } = await apiClient.get<BackofficeSupport>(`/clients/supports/${id}/`)
  return data
}

/** QR statique du support (identifiant + image PNG base64). */
export async function getClientSupportQrCode(
  id: string,
): Promise<{ token: string; qr_code_image: string }> {
  const { data } = await apiClient.get<{ token: string; qr_code_image: string }>(
    `/clients/supports/${id}/qr-code/`,
  )
  return data
}

export async function listTypesSupport(): Promise<TypeSupportRef[]> {
  const { data } = await apiClient.get<TypeSupportRef[] | ListEnvelope<TypeSupportRef>>(
    '/core/types-support/',
    { params: { no_pagination: true } },
  )
  return unwrap(data)
}

export async function listStatutsSupport(): Promise<StatutSupportRef[]> {
  const { data } = await apiClient.get<
    StatutSupportRef[] | ListEnvelope<StatutSupportRef>
  >('/core/statuts-support/', { params: { no_pagination: true } })
  return unwrap(data)
}

/**
 * Payload de POST /clients/supports/ (BackofficeSupportViewSet).
 *
 * `numero_carte` est OBLIGATOIRE côté backend : c'est la référence de la carte
 * parente. Le serveur force `type_support = TICKET_ELECTRONIQUE`, génère
 * `numero_unique` (STAR-…) et `qr_code_data` (UUID du support — c'est lui que
 * les transactions résolvent via /ventes/transactions/verifier-qr/).
 */
export interface ClientSupportPayload {
  type_support?: number
  numero_carte: string
  solde_montant?: string | number | null
  solde_volume?: string | number | null
  vehicule?: string | null
  profil_consommation?: string | null
  statut_support?: number | null
  date_emission?: string | null
  date_expiration?: string | null
  date_blocage?: string | null
  motif_blocage?: string | null
  est_personnalise?: boolean
}

export async function createClientSupport(
  payload: ClientSupportPayload,
): Promise<BackofficeSupport> {
  const { data } = await apiClient.post<BackofficeSupport>(
    '/clients/supports/',
    payload,
  )
  // Relire la ressource créée pour que l'interface s'appuie sur les valeurs
  // réellement enregistrées et normalisées par le backend.
  return data.id ? getClientSupport(data.id) : data
}
