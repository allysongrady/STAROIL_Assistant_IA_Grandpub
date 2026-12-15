import { useQuery } from '@tanstack/react-query'
import type {
  CompteFideliteFilters,
  MouvementFideliteFilters,
  ProgrammeFideliteFilters,
} from '../types'
import {
  listComptesFidelite,
  listMouvementsFidelite,
  listProgrammesFidelite,
  listTypesMouvementFidelite,
} from '../services'

export const fideliteQueryKeys = {
  all: ['fidelite'] as const,
  comptes: (filters: CompteFideliteFilters) => ['fidelite', 'comptes', filters] as const,
  mouvements: (filters: MouvementFideliteFilters) =>
    ['fidelite', 'mouvements', filters] as const,
  programmes: (filters: ProgrammeFideliteFilters) =>
    ['fidelite', 'programmes', filters] as const,
  typesMouvement: (filters: { page_size?: number }) =>
    ['fidelite', 'types-mouvement', filters] as const,
}

export function useCompteFideliteList(filters: CompteFideliteFilters = {}) {
  return useQuery({
    queryKey: fideliteQueryKeys.comptes(filters),
    queryFn: () => listComptesFidelite(filters),
  })
}

export function useMouvementFideliteList(filters: MouvementFideliteFilters = {}) {
  return useQuery({
    queryKey: fideliteQueryKeys.mouvements(filters),
    queryFn: () => listMouvementsFidelite(filters),
  })
}

export function useProgrammeFideliteList(filters: ProgrammeFideliteFilters = {}) {
  return useQuery({
    queryKey: fideliteQueryKeys.programmes(filters),
    queryFn: () => listProgrammesFidelite(filters),
  })
}

export function useTypeMouvementFideliteList(filters: { page_size?: number } = { page_size: 100 }) {
  return useQuery({
    queryKey: fideliteQueryKeys.typesMouvement(filters),
    queryFn: () => listTypesMouvementFidelite(filters),
  })
}