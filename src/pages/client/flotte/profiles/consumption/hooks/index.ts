import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '@/store'
import type { ProfilConsommationFilters } from '../types'
import { getProfilConsommation, listProfilsConsommation } from '../services'

export const profilConsommationQueryKeys = {
  all: ['profils-consommation'] as const,
  list: (filters: ProfilConsommationFilters, clientId?: string | null) =>
    ['profils-consommation', 'list', clientId, filters] as const,
  detail: (id: string) => ['profils-consommation', 'detail', id] as const,
}

export function useProfilConsommationList(
  filters: ProfilConsommationFilters = {},
  options: { enabled?: boolean } = {},
) {
  const clientId = useAuthStore((state) => state.user?.clientId)
  return useQuery({
    queryKey: profilConsommationQueryKeys.list(filters, clientId),
    queryFn: () => listProfilsConsommation(filters),
    enabled: options.enabled,
  })
}

export function useProfilConsommationDetail(id: string | null) {
  const clientId = useAuthStore((state) => state.user?.clientId)
  return useQuery({
    queryKey: [...profilConsommationQueryKeys.detail(id ?? ''), clientId],
    queryFn: () => getProfilConsommation(id as string),
    enabled: Boolean(id),
  })
}