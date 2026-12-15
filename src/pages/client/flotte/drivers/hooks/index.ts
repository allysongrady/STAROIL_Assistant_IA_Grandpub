import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/store'
import type { ConducteurFilters, ConducteurFormValues } from '../types'
import {
  createConducteur,
  deleteConducteur,
  getConducteur,
  listConducteurs,
  updateConducteur,
} from '../services'

export const conducteurQueryKeys = {
  all: ['conducteurs'] as const,
  list: (filters: ConducteurFilters, clientId?: string | null) =>
    ['conducteurs', 'list', clientId, filters] as const,
  detail: (id: string) => ['conducteurs', 'detail', id] as const,
}

export function useConducteurList(filters: ConducteurFilters = {}) {
  const clientId = useAuthStore((state) => state.user?.clientId)
  return useQuery({
    queryKey: conducteurQueryKeys.list(filters, clientId),
    queryFn: () => listConducteurs(filters),
  })
}

export function useConducteurDetail(id: string | null) {
  const clientId = useAuthStore((state) => state.user?.clientId)
  return useQuery({
    queryKey: [...conducteurQueryKeys.detail(id ?? ''), clientId],
    queryFn: () => getConducteur(id as string),
    enabled: Boolean(id),
  })
}

export function useCreateConducteur() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (values: ConducteurFormValues) => createConducteur(values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: conducteurQueryKeys.all })
    },
  })
}

export function useUpdateConducteur() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, values }: { id: string; values: Partial<ConducteurFormValues> }) =>
      updateConducteur(id, values),
    onSuccess: (_data, { id }) => {
      queryClient.invalidateQueries({ queryKey: conducteurQueryKeys.all })
      queryClient.invalidateQueries({ queryKey: conducteurQueryKeys.detail(id) })
    },
  })
}

export function useDeleteConducteur() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteConducteur(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: conducteurQueryKeys.all })
    },
  })
}