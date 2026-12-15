import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/store'
import type { AffectationFilters, AffectationFormValues } from '../types'
import {
  createAffectation,
  deleteAffectation,
  getAffectation,
  listAffectations,
  updateAffectation,
} from '../services'

export const affectationQueryKeys = {
  all: ['affectations'] as const,
  list: (filters: AffectationFilters, clientId?: string | null) =>
    ['affectations', 'list', clientId, filters] as const,
  detail: (id: number) => ['affectations', 'detail', id] as const,
}

export function useAffectationList(filters: AffectationFilters = {}, enabled = true) {
  const clientId = useAuthStore((state) => state.user?.clientId)
  return useQuery({
    queryKey: affectationQueryKeys.list(filters, clientId),
    queryFn: () => listAffectations(filters),
    enabled,
  })
}

export function useAffectationDetail(id: number | null) {
  const clientId = useAuthStore((state) => state.user?.clientId)
  return useQuery({
    queryKey: [...affectationQueryKeys.detail(id ?? 0), clientId],
    queryFn: () => getAffectation(id as number),
    enabled: id !== null,
  })
}

export function useCreateAffectation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (values: AffectationFormValues) => createAffectation(values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: affectationQueryKeys.all })
    },
  })
}

export function useUpdateAffectation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, values }: { id: number; values: Partial<AffectationFormValues> }) =>
      updateAffectation(id, values),
    onSuccess: (_data, { id }) => {
      queryClient.invalidateQueries({ queryKey: affectationQueryKeys.all })
      queryClient.invalidateQueries({ queryKey: affectationQueryKeys.detail(id) })
    },
  })
}

export function useDeleteAffectation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => deleteAffectation(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: affectationQueryKeys.all })
    },
  })
}
