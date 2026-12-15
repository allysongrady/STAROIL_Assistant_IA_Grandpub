import { apiClient } from '@/lib'
import type {
  ClientRef,
  Commande,
  CommandeFormValues,
  LigneCommande,
  LigneCommandeFormValues,
  SupportRef,
  TraitementCommande,
  TraitementCommandeFormValues,
} from '../types'

export interface CommandePayload {
  client: string
  type_commande: number
  montant_total: string | null
  mode_paiement: number | null
  statut_commande: number
  reference_paiement: string | null
  date_commande: string | null
}

export interface LigneCommandePayload {
  commande: string
  support: string
  montant: string | null
  volume: string | null
  description: string | null
}

export interface TraitementCommandePayload {
  commande: string
  statut: number
  commentaire: string | null
  date_traitement: string | null
}

function strOrNull(value: unknown): string | null {
  if (value == null || value === '') return null
  return String(value)
}

function dtOrNull(value: unknown): string | null {
  if (value == null || value === '') return null
  const date = new Date(value as string)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

function toCommandePayload(values: CommandeFormValues): CommandePayload {
  return {
    client: values.client,
    type_commande: values.type_commande,
    montant_total: strOrNull(values.montant_total),
    mode_paiement: values.mode_paiement || null,
    statut_commande: values.statut_commande,
    reference_paiement: strOrNull(values.reference_paiement),
    date_commande: dtOrNull(values.date_commande),
  }
}

function toLignePayload(values: LigneCommandeFormValues): LigneCommandePayload {
  return {
    commande: values.commande,
    support: values.support,
    montant: strOrNull(values.montant),
    volume: strOrNull(values.volume),
    description: strOrNull(values.description),
  }
}

function toTraitementPayload(values: TraitementCommandeFormValues): TraitementCommandePayload {
  return {
    commande: values.commande,
    statut: values.statut,
    commentaire: strOrNull(values.commentaire),
    date_traitement: dtOrNull(values.date_traitement),
  }
}

async function unwrap<T>(response: { data: T[] | { results?: T[] } }): Promise<T[]> {
  return Array.isArray(response.data) ? response.data : response.data.results ?? []
}

// Commandes
export async function listCommandes(): Promise<Commande[]> {
  const { data } = await apiClient.get<Commande[] | { results: Commande[] }>(
    '/ventes/commandes/',
    { params: { no_pagination: true } },
  )
  return unwrap({ data })
}

export async function getCommande(id: string): Promise<Commande> {
  const { data } = await apiClient.get<Commande>(`/ventes/commandes/${id}/`)
  return data
}

export async function createCommande(values: CommandeFormValues): Promise<Commande> {
  const { data } = await apiClient.post<Commande>('/ventes/commandes/', toCommandePayload(values))
  return data
}

export async function updateCommande(
  id: string,
  values: Partial<CommandeFormValues>,
): Promise<Commande> {
  const { data } = await apiClient.put<Commande>(
    `/ventes/commandes/${id}/`,
    toCommandePayload(values as CommandeFormValues),
  )
  return data
}

export async function deleteCommande(id: string): Promise<{ ok: true; id: string }> {
  await apiClient.delete(`/ventes/commandes/${id}/`)
  return { ok: true, id }
}

// Lignes de commande
export async function listLignes(commandeId?: string): Promise<LigneCommande[]> {
  const { data } = await apiClient.get<LigneCommande[] | { results: LigneCommande[] }>(
    '/ventes/lignes-commande/',
    { params: { no_pagination: true, ...(commandeId ? { commande: commandeId } : {}) } },
  )
  return unwrap({ data })
}

export async function getLigne(id: string): Promise<LigneCommande> {
  const { data } = await apiClient.get<LigneCommande>(`/ventes/lignes-commande/${id}/`)
  return data
}

export async function createLigne(values: LigneCommandeFormValues): Promise<LigneCommande> {
  const { data } = await apiClient.post<LigneCommande>(
    '/ventes/lignes-commande/',
    toLignePayload(values),
  )
  return data
}

export async function updateLigne(
  id: string,
  values: Partial<LigneCommandeFormValues>,
): Promise<LigneCommande> {
  const { data } = await apiClient.put<LigneCommande>(
    `/ventes/lignes-commande/${id}/`,
    toLignePayload(values as LigneCommandeFormValues),
  )
  return data
}

export async function deleteLigne(id: string): Promise<{ ok: true; id: string }> {
  await apiClient.delete(`/ventes/lignes-commande/${id}/`)
  return { ok: true, id }
}

// Traitements de commande
export async function listTraitements(commandeId?: string): Promise<TraitementCommande[]> {
  const { data } = await apiClient.get<
    TraitementCommande[] | { results: TraitementCommande[] }
  >('/ventes/traitements-commande/', {
    params: { no_pagination: true, ...(commandeId ? { commande: commandeId } : {}) },
  })
  return unwrap({ data })
}

export async function createTraitement(
  values: TraitementCommandeFormValues,
): Promise<TraitementCommande> {
  const { data } = await apiClient.post<TraitementCommande>(
    '/ventes/traitements-commande/',
    toTraitementPayload(values),
  )
  return data
}

export async function deleteTraitement(id: number): Promise<{ ok: true; id: number }> {
  await apiClient.delete(`/ventes/traitements-commande/${id}/`)
  return { ok: true, id }
}

// Lookups
export async function listClientsForCommande(): Promise<ClientRef[]> {
  const { data } = await apiClient.get<ClientRef[] | { results: ClientRef[] }>(
    '/referentiel/clients/',
    { params: { no_pagination: true } },
  )
  return unwrap({ data })
}

export async function listSupportsForCommande(): Promise<SupportRef[]> {
  const { data } = await apiClient.get<SupportRef[] | { results: SupportRef[] }>(
    '/ventes/supports/',
    { params: { no_pagination: true } },
  )
  return unwrap({ data })
}

export interface TypeCommande {
  id: number
  code: string
  description: string | null
}

export async function listTypesCommande(): Promise<TypeCommande[]> {
  const { data } = await apiClient.get<TypeCommande[] | { results: TypeCommande[] }>(
    '/core/types-commande/',
    { params: { no_pagination: true } },
  )
  return unwrap({ data })
}

export interface StatutCommande {
  id: number
  code: string
  description: string | null
}

export async function listStatutsCommande(): Promise<StatutCommande[]> {
  const { data } = await apiClient.get<StatutCommande[] | { results: StatutCommande[] }>(
    '/core/statuts-commande/',
    { params: { no_pagination: true } },
  )
  return unwrap({ data })
}

export interface ModePaiement {
  id: number
  code: string
  description: string | null
}

export async function listModesPaiement(): Promise<ModePaiement[]> {
  const { data } = await apiClient.get<ModePaiement[] | { results: ModePaiement[] }>(
    '/core/modes-paiement/',
    { params: { no_pagination: true } },
  )
  return unwrap({ data })
}

/** Type de carburant (GET /api/v1/core/types-carburant/) — mapping ID → code carte. */
export interface TypeCarburant {
  id: number
  code: string
  description?: string | null
}

export async function listTypesCarburant(): Promise<TypeCarburant[]> {
  const { data } = await apiClient.get<TypeCarburant[] | { results: TypeCarburant[] }>(
    '/core/types-carburant/',
    { params: { no_pagination: true } },
  )
  return unwrap({ data })
}
