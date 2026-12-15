import { apiClient } from '@/lib'
import type { ClientOption, PaginatedList, VueConsommationVehicule } from '../types'

export interface ConsommationListParams {
  client?: string
  immatriculation?: string
  marque?: string
  nom_client?: string
  vehicule?: string
  search?: string
  ordering?: string
  page?: number
  page_size?: number
}

export async function listConsommationsVehicules(
  params: ConsommationListParams = {},
): Promise<PaginatedList<VueConsommationVehicule>> {
  const { data } = await apiClient.get<PaginatedList<VueConsommationVehicule>>(
    '/supervision/reporting/consommation-vehicule/',
    { params: { ...params } },
  )
  return data
}

export async function getConsommationVehicule(
  vehiculeId: string,
): Promise<VueConsommationVehicule> {
  const { data } = await apiClient.get<VueConsommationVehicule>(
    `/supervision/reporting/consommation-vehicule/${vehiculeId}/`,
  )
  return data
}

/** Liste des clients pour le filtre de la vue (référentiel clients du swagger). */
export async function listClientsForConsommation(): Promise<ClientOption[]> {
  const { data } = await apiClient.get<ClientOption[] | { results: ClientOption[] }>(
    '/referentiel/clients/',
    { params: { page_size: 200, ordering: 'raison_sociale' } },
  )
  return Array.isArray(data) ? data : (data.results ?? [])
}