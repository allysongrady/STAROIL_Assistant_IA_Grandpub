import { apiClient } from '@/lib'
import { getCurrentClientId } from '@/lib/current-client'
import type {
  PaginatedProfils,
  ProfilConsommation,
  ProfilConsommationFilters,
} from '../types'

// Endpoint réel du backend (contrat publié sur /api/v1/docs/), module en lecture seule.
const BASE_PROFILS = '/clients/profils-consommation/'

interface Paginated<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

function normalize<T>(data: T[] | Paginated<T>): Paginated<T> {
  if (Array.isArray(data)) {
    return { count: data.length, next: null, previous: null, results: data }
  }
  return data
}

export async function listProfilsConsommation(
  filters: ProfilConsommationFilters = {},
): Promise<PaginatedProfils> {
  const clientId = await getCurrentClientId()
  const { data } = await apiClient.get<
    ProfilConsommation[] | Paginated<ProfilConsommation>
  >(BASE_PROFILS, { params: { ...filters, client: clientId } })
  const result = normalize<ProfilConsommation>(data)
  const profiles = result.results.filter((profile) => profile.client === clientId)
  return {
    ...result,
    count: profiles.length === result.results.length ? result.count : profiles.length,
    results: profiles,
  }
}

export async function getProfilConsommation(id: string): Promise<ProfilConsommation> {
  const { data } = await apiClient.get<ProfilConsommation>(`${BASE_PROFILS}${id}/`)
  return data
}
