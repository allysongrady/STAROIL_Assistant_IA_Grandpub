import { apiClient } from '@/lib'
import type {
  CompteFidelite,
  CompteFideliteFilters,
  MouvementFidelite,
  MouvementFideliteFilters,
  Paginated,
  PaginatedComptesFidelite,
  PaginatedMouvementsFidelite,
  PaginatedProgrammesFidelite,
  PaginatedTypesMouvementFidelite,
  ProgrammeFidelite,
  ProgrammeFideliteFilters,
  TypeMouvementFidelite,
} from '../types'

// Endpoints réels du backend (contrat publié sur /api/v1/docs/) : la fidélité
// est gérée côté finance, pas côté référentiel.
const BASE_COMPTES = '/finance/comptes-fidelite'
const BASE_MOUVEMENTS = '/finance/mouvements-fidelite'
const BASE_PROGRAMMES = '/finance/programmes-fidelite'
const BASE_TYPES_MOUVEMENT = '/core/types-mouvement-fidelite'

function normalize<T>(data: T[] | Paginated<T>): Paginated<T> {
  if (Array.isArray(data)) {
    return { count: data.length, next: null, previous: null, results: data }
  }
  return data
}

export async function listComptesFidelite(
  filters: CompteFideliteFilters = {},
): Promise<PaginatedComptesFidelite> {
  const { data } = await apiClient.get<CompteFidelite[] | Paginated<CompteFidelite>>(
    BASE_COMPTES,
    { params: { ...filters } },
  )
  return normalize<CompteFidelite>(data)
}

export async function listMouvementsFidelite(
  filters: MouvementFideliteFilters = {},
): Promise<PaginatedMouvementsFidelite> {
  const { data } = await apiClient.get<MouvementFidelite[] | Paginated<MouvementFidelite>>(
    BASE_MOUVEMENTS,
    { params: { ...filters } },
  )
  return normalize<MouvementFidelite>(data)
}

export async function listProgrammesFidelite(
  filters: ProgrammeFideliteFilters = {},
): Promise<PaginatedProgrammesFidelite> {
  const { data } = await apiClient.get<ProgrammeFidelite[] | Paginated<ProgrammeFidelite>>(
    BASE_PROGRAMMES,
    { params: { ...filters } },
  )
  return normalize<ProgrammeFidelite>(data)
}

export async function listTypesMouvementFidelite(
  filters: { search?: string; code?: string; page_size?: number } = {},
): Promise<PaginatedTypesMouvementFidelite> {
  const { data } = await apiClient.get<TypeMouvementFidelite[] | Paginated<TypeMouvementFidelite>>(
    BASE_TYPES_MOUVEMENT,
    { params: { ...filters } },
  )
  return normalize<TypeMouvementFidelite>(data)
}