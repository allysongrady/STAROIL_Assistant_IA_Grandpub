import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/store'
import type { VehiculeFilters, VehiculeFormValues } from '../types'
import {
  assignProfilConsommation,
  createVehicule,
  deleteVehicule,
  getVehicule,
  listProfilsConsommation,
  listTypesCarburant,
  listVehicules,
  updateVehicule,
} from '../services'

export const vehiculeQueryKeys = {
  all: ['vehicules'] as const,
  list: (filters: VehiculeFilters, clientId?: string | null) =>
    ['vehicules', 'list', clientId, filters] as const,
  detail: (id: string) => ['vehicules', 'detail', id] as const,
  typesCarburant: ['vehicules', 'types-carburant'] as const,
  profils: ['vehicules', 'profils-consommation'] as const,
}

export function useVehiculeList(filters: VehiculeFilters = {}) {
  const clientId = useAuthStore((state) => state.user?.clientId)
  return useQuery({
    queryKey: vehiculeQueryKeys.list(filters, clientId),
    queryFn: () => listVehicules(filters),
  })
}

export function useVehiculeDetail(id: string | null) {
  const clientId = useAuthStore((state) => state.user?.clientId)
  return useQuery({
    queryKey: [...vehiculeQueryKeys.detail(id ?? ''), clientId],
    queryFn: () => getVehicule(id as string),
    enabled: Boolean(id),
  })
}

export function useCreateVehicule() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (values: VehiculeFormValues) => createVehicule(values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: vehiculeQueryKeys.all })
    },
  })
}

export function useUpdateVehicule() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, values }: { id: string; values: Partial<VehiculeFormValues> }) =>
      updateVehicule(id, values),
    onSuccess: (_data, { id }) => {
      queryClient.invalidateQueries({ queryKey: vehiculeQueryKeys.all })
      queryClient.invalidateQueries({ queryKey: vehiculeQueryKeys.detail(id) })
    },
  })
}

export function useAssignProfilConsommation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, profilId }: { id: string; profilId: string | null }) =>
      assignProfilConsommation(id, profilId),
    onSuccess: (_data, { id }) => {
      queryClient.invalidateQueries({ queryKey: vehiculeQueryKeys.all })
      queryClient.invalidateQueries({ queryKey: vehiculeQueryKeys.detail(id) })
    },
  })
}

export function useDeleteVehicule() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteVehicule(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: vehiculeQueryKeys.all })
    },
  })
}

export function useTypeCarburantList() {
  return useQuery({
    queryKey: vehiculeQueryKeys.typesCarburant,
    queryFn: listTypesCarburant,
    staleTime: 5 * 60 * 1000,
  })
}

/**
 * Profils de consommation : entreprise uniquement. `enabled = false` évite
 * l'appel API chez les profils qui ne gèrent pas les profils (particulier).
 */
export function useProfilList(enabled = true) {
  const clientId = useAuthStore((state) => state.user?.clientId)
  return useQuery({
    queryKey: [...vehiculeQueryKeys.profils, clientId],
    queryFn: listProfilsConsommation,
    staleTime: 5 * 60 * 1000,
    enabled,
  })
}
