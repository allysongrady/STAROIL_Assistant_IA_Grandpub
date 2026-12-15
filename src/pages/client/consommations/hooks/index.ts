import { useQuery } from '@tanstack/react-query'
import {
  getConsommationVehicule,
  listClientsForConsommation,
  listConsommationsVehicules,
  type ConsommationListParams,
} from '../services/consommationService'

export const consommationQueryKeys = {
  list: (params: ConsommationListParams) => ['consommation', params] as const,
  detail: (vehiculeId: string) => ['consommation', 'vehicule', vehiculeId] as const,
  clients: ['consommation', 'clients'] as const,
}

export function useConsommationList(params: ConsommationListParams = {}) {
  return useQuery({
    queryKey: consommationQueryKeys.list(params),
    queryFn: () => listConsommationsVehicules(params),
  })
}

export function useConsommationDetail(vehiculeId: string | null) {
  return useQuery({
    queryKey: consommationQueryKeys.detail(vehiculeId ?? ''),
    queryFn: () => getConsommationVehicule(vehiculeId as string),
    enabled: vehiculeId !== null,
  })
}

export function useClientsForConsommation() {
  return useQuery({
    queryKey: consommationQueryKeys.clients,
    queryFn: listClientsForConsommation,
    staleTime: 5 * 60 * 1000,
  })
}