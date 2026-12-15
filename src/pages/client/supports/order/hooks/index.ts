import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type {
  CommandeFormValues,
  LigneCommandeFormValues,
  TraitementCommandeFormValues,
} from '../types'
import {
  listCommandes,
  getCommande,
  createCommande,
  updateCommande,
  deleteCommande,
  listLignes,
  createLigne,
  updateLigne,
  deleteLigne,
  listTraitements,
  createTraitement,
  deleteTraitement,
  listTypesCarburant,
} from '../services'

export const commandeQueryKeys = {
  root: ['commandes'] as const,
  commandes: ['commandes', 'list'] as const,
  commande: (id: string) => ['commandes', 'detail', id] as const,
  lignes: ['commandes', 'lignes'] as const,
  traitements: ['commandes', 'traitements'] as const,
  typesCarburant: ['types-carburant'] as const,
}

export function useTypesCarburantList(enabled = true) {
  return useQuery({
    queryKey: commandeQueryKeys.typesCarburant,
    queryFn: listTypesCarburant,
    enabled,
    staleTime: 5 * 60 * 1000,
  })
}

export function useCommandeList(enabled = true) {
  return useQuery({
    queryKey: commandeQueryKeys.commandes,
    queryFn: listCommandes,
    enabled,
  })
}

export function useCommande(id?: string | null) {
  return useQuery({
    queryKey: commandeQueryKeys.commande(id ?? ''),
    queryFn: () => getCommande(id!),
    enabled: Boolean(id),
  })
}

export const useCommandeDetail = useCommande

export function useCreateCommande() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (values: CommandeFormValues) => createCommande(values),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: commandeQueryKeys.commandes })
    },
  })
}

export function useUpdateCommande() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, values }: { id: string; values: Partial<CommandeFormValues> }) =>
      updateCommande(id, values),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: commandeQueryKeys.root })
    },
  })
}

export function useDeleteCommande() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteCommande(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: commandeQueryKeys.commandes })
    },
  })
}

// Lignes
export function useLigneList(commandeId: string | null) {
  return useQuery({
    queryKey: [...commandeQueryKeys.lignes, commandeId],
    queryFn: () => listLignes(commandeId ?? undefined),
    enabled: commandeId !== null,
  })
}

export function useCreateLigne() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (values: LigneCommandeFormValues) => createLigne(values),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: commandeQueryKeys.lignes })
    },
  })
}

export function useUpdateLigne() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, values }: { id: string; values: Partial<LigneCommandeFormValues> }) =>
      updateLigne(id, values),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: commandeQueryKeys.lignes })
    },
  })
}

export function useDeleteLigne() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteLigne(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: commandeQueryKeys.lignes })
    },
  })
}

// Traitements
export function useTraitementList(commandeId: string | null) {
  return useQuery({
    queryKey: [...commandeQueryKeys.traitements, commandeId],
    queryFn: () => listTraitements(commandeId ?? undefined),
    enabled: commandeId !== null,
  })
}

export function useCreateTraitement() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (values: TraitementCommandeFormValues) => createTraitement(values),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: commandeQueryKeys.traitements })
    },
  })
}

export function useDeleteTraitement() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => deleteTraitement(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: commandeQueryKeys.traitements })
    },
  })
}
