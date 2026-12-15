// Services transactions du client connecté (communs entreprise + particulier).
//
// La liste et le select de réclamation utilisent le même endpoint scopé :
//   GET /clients/moi/transactions/                    liste paginée "moi"
//   GET /clients/moi/transactions/{id}/               détail scopé "moi"
//   GET /clients/moi/transactions/{id}/justificatif/  justificatif (PDF)
//
// Le détail historique reste servi par GET /ventes/transactions/{id}/.
// `apiClient` préfixe déjà avec /api/v1 (voir config/env), d'où les chemins
// relatifs ci-dessous.
import { apiClient } from '@/lib'
import { env } from '@/config'
import { useAuthStore } from '@/store'
import type {
  ClientTransactionsFilters,
  Devise,
  MyTransaction,
  MyTransactionTentative,
  Paginated,
  StationOption,
  SupportOption,
  TypeCarburant,
  VehiculeOption,
} from './types'

async function unwrap<T>(response: { data: T[] | { results?: T[] } }): Promise<T[]> {
  return Array.isArray(response.data) ? response.data : (response.data.results ?? [])
}

const MY_TRANSACTIONS_BASE_PATH = '/clients/moi/transactions/'
const TRANSACTIONS_BASE_PATH = '/ventes/transactions/'

type QueryValue = string | number | boolean | null | undefined

function toRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}
}

function firstString(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === 'string' && value.trim() !== '') return value
    if (typeof value === 'number') return String(value)
  }
  return ''
}

/** Normalise une réponse DRF : liste paginée, enveloppe `results` ou tableau brut. */
function toPaginated<T>(data: unknown): Paginated<T> {
  if (Array.isArray(data)) {
    const results = data as T[]
    return { count: results.length, next: null, previous: null, results }
  }

  const raw = toRecord(data)
  const results = Array.isArray(raw.results)
    ? (raw.results as T[])
    : Array.isArray(raw.data)
      ? (raw.data as T[])
      : []
  const count = Number(raw.count)

  return {
    count: Number.isFinite(count) ? count : results.length,
    next: typeof raw.next === 'string' ? raw.next : null,
    previous: typeof raw.previous === 'string' ? raw.previous : null,
    results,
  }
}

/** Traduit les seuls filtres acceptés par GET /clients/moi/transactions/. */
export function toMyTransactionQueryParams(
  filters: ClientTransactionsFilters = {},
): Record<string, QueryValue> {
  return { search: filters.search?.trim() || undefined }
}

interface MyTransactionsPageOptions {
  page?: number
  pageSize?: number
  ordering?: string
}

/**
 * Liste paginée du client connecté, servie par GET /clients/moi/transactions/.
 * Recherche, tri et pagination sont appliqués côté serveur.
 */
export async function listMyTransactionsPage(
  filters: ClientTransactionsFilters = {},
  options: MyTransactionsPageOptions = {},
): Promise<Paginated<MyTransaction>> {
  const { page = 1, pageSize = 10, ordering } = options
  const { data } = await apiClient.get<unknown>(MY_TRANSACTIONS_BASE_PATH, {
    params: {
      ...toMyTransactionQueryParams(filters),
      ordering: ordering || undefined,
      page,
      page_size: pageSize,
    },
  })
  return toPaginated<MyTransaction>(data)
}

/** Détail d'une transaction via GET /ventes/transactions/{id}/. */
export async function getClientTransaction(id: string): Promise<MyTransaction> {
  const { data } = await apiClient.get<MyTransaction>(`${TRANSACTIONS_BASE_PATH}${id}/`)
  return data
}

/** Stations du réseau (liste déroulante de filtre). */
export async function listStations(): Promise<StationOption[]> {
  const { data } = await apiClient.get<unknown>('/reseau/stations/', {
    // `no_pagination` est ignoré si le Back ne le gère pas : `page_size` prend
    // alors le relais, ce qui rend l'appel robuste aux deux configurations.
    params: { no_pagination: true, page_size: 200, ordering: 'nom' },
  })
  return toPaginated<Record<string, unknown>>(data).results.map((raw) => ({
    id: firstString(raw.id),
    nom: firstString(raw.nom, raw.code_station),
    code_station: firstString(raw.code_station),
  }))
}

/** Supports du client (liste déroulante de filtre). */
export async function listClientSupports(clientId: string): Promise<SupportOption[]> {
  const { data } = await apiClient.get<unknown>('/ventes/supports/', {
    params: {
      client: clientId,
      no_pagination: true,
      page_size: 200,
      ordering: 'numero_unique',
    },
  })
  return toPaginated<Record<string, unknown>>(data).results.map((raw) => ({
    id: firstString(raw.id),
    numero_unique: firstString(raw.numero_unique),
    type_support_display: firstString(raw.type_support_display),
  }))
}

/** Véhicules du client (liste déroulante de filtre). */
export async function listClientVehicules(clientId: string): Promise<VehiculeOption[]> {
  const { data } = await apiClient.get<unknown>('/clients/vehicules/', {
    params: {
      client: clientId,
      no_pagination: true,
      page_size: 200,
      ordering: 'immatriculation',
    },
  })
  return toPaginated<Record<string, unknown>>(data).results.map((raw) => ({
    id: firstString(raw.id),
    immatriculation: firstString(raw.immatriculation),
    marque: firstString(raw.marque) || null,
    modele: firstString(raw.modele) || null,
  }))
}

/**
 * Toutes les transactions du client connecté (même endpoint que la liste),
 * éventuellement filtrées par recherche ; utilisé par l'export.
 */
export async function listAllMyTransactions(
  filters: ClientTransactionsFilters = {},
): Promise<MyTransaction[]> {
  const { data } = await apiClient.get<MyTransaction[] | { results: MyTransaction[] }>(
    MY_TRANSACTIONS_BASE_PATH,
    { params: { ...toMyTransactionQueryParams(filters), no_pagination: true } },
  )
  return unwrap({ data })
}

/** Liste complète utilisée comme `queryFn` (sans argument de contexte). */
export async function listMyTransactions(): Promise<MyTransaction[]> {
  return listAllMyTransactions()
}

export async function getMyTransaction(id: string): Promise<MyTransaction> {
  const { data } = await apiClient.get<MyTransaction>(`/clients/moi/transactions/${id}/`)
  return data
}

export async function listMyTentatives(supportId?: string): Promise<MyTransactionTentative[]> {
  const { data } = await apiClient.get<
    MyTransactionTentative[] | { results: MyTransactionTentative[] }
  >('/ventes/transaction-tentatives/', {
    params: { no_pagination: true, ...(supportId ? { support: supportId } : {}) },
  })
  return unwrap({ data })
}

export async function listTypesCarburant(): Promise<TypeCarburant[]> {
  const { data } = await apiClient.get<TypeCarburant[] | { results: TypeCarburant[] }>(
    '/core/types-carburant/',
    { params: { no_pagination: true } },
  )
  return unwrap({ data })
}

export async function listDevises(): Promise<Devise[]> {
  const { data } = await apiClient.get<Devise[] | { results: Devise[] }>(
    '/core/devises/',
    { params: { no_pagination: true } },
  )
  return unwrap({ data })
}

interface PrixCarburantRaw {
  type_carburant: number
  type_carburant_code?: string
  devise: number
  devise_code?: string
  code?: string
  prix_unitaire: number
}

/** Prix des carburants à la pompe (GET /api/v1/reseau/prix-carburants/). */
export async function listPrixCarburant(): Promise<{
  type_carburant: number
  type_carburant_code: string
  devise: number
  devise_code: string
  prix_unitaire: number
}[]> {
  const { data } = await apiClient.get<PrixCarburantRaw[] | { results?: PrixCarburantRaw[] }>(
    '/reseau/prix-carburants/',
    { params: { no_pagination: true } },
  )
  const results = Array.isArray(data) ? data : (data.results ?? [])
  return results.map((item) => ({
    type_carburant: item.type_carburant,
    type_carburant_code: item.type_carburant_code || item.code || '',
    devise: item.devise,
    devise_code: item.devise_code || item.code || '',
    prix_unitaire: item.prix_unitaire,
  }))
}

// Télécharge le justificatif PDF d'une transaction.
// `apiClient` ne gère que le JSON : on passe par fetch pour récupérer le Blob.
export async function downloadTransactionJustificatif(id: string): Promise<Blob> {
  const accessToken = useAuthStore.getState().accessToken
  const base = env.apiBaseUrl.replace(/\/+$/, '')
  const response = await fetch(`${base}/clients/moi/transactions/${id}/justificatif/`, {
    headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
    credentials: 'include',
  })
  if (!response.ok) {
    const text = await response.text().catch(() => '')
    throw new Error(text || `Erreur ${response.status}.`)
  }
  return response.blob()
}
