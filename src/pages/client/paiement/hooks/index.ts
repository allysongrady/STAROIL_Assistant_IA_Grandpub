import { useQuery } from '@tanstack/react-query'
import type { PaiementFilters } from '../types'
import { getPaiement, listDevises, listModesPaiement, listPaiements, listStatutsPaiement } from '../services'

export const paiementsQueryKeys = {
  all: ['paiements'] as const,
  list: (filters: PaiementFilters) => ['paiements', 'list', filters] as const,
  detail: (id: string) => ['paiements', 'detail', id] as const,
  modes: ['paiements', 'referentiel', 'modes'] as const,
  statuts: ['paiements', 'referentiel', 'statuts'] as const,
  devises: ['paiements', 'referentiel', 'devises'] as const,
}

export function usePaiements(filters: PaiementFilters = {}) {
  return useQuery({
    queryKey: paiementsQueryKeys.list(filters),
    queryFn: () => listPaiements(filters),
  })
}

export function usePaiement(id: string | undefined) {
  return useQuery({
    queryKey: paiementsQueryKeys.detail(id ?? ''),
    queryFn: () => getPaiement(id as string),
    enabled: Boolean(id),
  })
}

export function useModesPaiement() {
  return useQuery({
    queryKey: paiementsQueryKeys.modes,
    queryFn: listModesPaiement,
    staleTime: 5 * 60 * 1000,
  })
}

export function useStatutsPaiement() {
  return useQuery({
    queryKey: paiementsQueryKeys.statuts,
    queryFn: listStatutsPaiement,
    staleTime: 5 * 60 * 1000,
  })
}

export function useDevisesPaiement() {
  return useQuery({
    queryKey: paiementsQueryKeys.devises,
    queryFn: listDevises,
    staleTime: 5 * 60 * 1000,
  })
}
