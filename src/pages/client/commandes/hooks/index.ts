import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/store'
import type { CommandeActionCode, CommandeCreateValues, CommandeFilters } from '../types'
import {
  creerMaCommande,
  executerActionCommande,
  getCommandeHistorique,
  getMaCommande,
  listDevises,
  listMesCommandes,
  listModesPaiement,
  listModesReglement,
  listStatutsCommande,
  listTypesCommande,
  listVehiculesReferentiel,
  modifierMaCommande,
} from '../services'
import { listTypesCarburant, listPrixCarburant } from '@/services/transactions'

export const commandesQueryKeys = {
  all: ['commandes-client'] as const,
  list: (filters: CommandeFilters) => ['commandes-client', 'list', filters] as const,
  detail: (id: string) => ['commandes-client', 'detail', id] as const,
  historique: (id: string) => ['commandes-client', 'historique', id] as const,
  vehicules: ['commandes-client', 'referentiel', 'vehicules'] as const,
  modesReglement: ['commandes-client', 'referentiel', 'modes-reglement'] as const,
}

export function useMesCommandes(filters: CommandeFilters = {}, enabled = true) {
  const clientId = useAuthStore((state) => state.user?.clientId)
  return useQuery({
    queryKey: [...commandesQueryKeys.list(filters), clientId],
    queryFn: () => listMesCommandes(filters),
    enabled,
  })
}

export function useMaCommande(id: string | undefined) {
  return useQuery({
    queryKey: commandesQueryKeys.detail(id ?? ''),
    queryFn: () => getMaCommande(id as string),
    enabled: Boolean(id),
  })
}

export function useCommandeHistorique(id: string | undefined) {
  return useQuery({
    queryKey: commandesQueryKeys.historique(id ?? ''),
    queryFn: () => getCommandeHistorique(id as string),
    enabled: Boolean(id),
  })
}

export function useVehiculesReferentiel() {
  const clientId = useAuthStore((state) => state.user?.clientId)
  return useQuery({
    queryKey: [...commandesQueryKeys.vehicules, clientId],
    queryFn: listVehiculesReferentiel,
    staleTime: 5 * 60 * 1000,
  })
}

export function useModesReglement() {
  return useQuery({
    queryKey: commandesQueryKeys.modesReglement,
    queryFn: listModesReglement,
    staleTime: 5 * 60 * 1000,
  })
}

/** Types de commande à valeurs entières (GET /api/v1/core/types-commande/). */
export function useTypesCommande() {
  return useQuery({
    queryKey: [...commandesQueryKeys.all, 'referentiel', 'types-commande'],
    queryFn: listTypesCommande,
    staleTime: 5 * 60 * 1000,
  })
}

/** Types de carburant entiers (GET /api/v1/core/types-carburant/). */
export function useTypesCarburant() {
  return useQuery({
    queryKey: [...commandesQueryKeys.all, 'referentiel', 'types-carburant'],
    queryFn: listTypesCarburant,
    staleTime: 5 * 60 * 1000,
  })
}

/** Prix des carburants à la pompe (GET /api/v1/reseau/prix-carburants/). */
export function usePrixCarburant() {
  return useQuery({
    queryKey: [...commandesQueryKeys.all, 'referentiel', 'prix-carburant'],
    queryFn: listPrixCarburant,
    staleTime: 5 * 60 * 1000,
  })
}

/** Modes de paiement à valeurs entières (GET /api/v1/core/modes-paiement/). */
export function useModesPaiement() {
  return useQuery({
    queryKey: [...commandesQueryKeys.all, 'referentiel', 'modes-paiement'],
    queryFn: listModesPaiement,
    staleTime: 5 * 60 * 1000,
  })
}

/** Statuts de commande à valeurs entières (GET /api/v1/core/statuts-commande/). */
export function useStatutsCommande(enabled = true) {
  return useQuery({
    queryKey: [...commandesQueryKeys.all, 'referentiel', 'statuts-commande'],
    queryFn: listStatutsCommande,
    staleTime: 5 * 60 * 1000,
    enabled,
  })
}

/** Devises à valeurs entières (GET /api/v1/core/devises/). */
export function useDevises() {
  return useQuery({
    queryKey: [...commandesQueryKeys.all, 'referentiel', 'devises'],
    queryFn: listDevises,
    staleTime: 5 * 60 * 1000,
  })
}

export function useCreerCommande() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (values: CommandeCreateValues) => creerMaCommande(values),
    onSuccess: (commande) => {
      void queryClient.invalidateQueries({ queryKey: commandesQueryKeys.all })
      if (commande.id) {
        queryClient.setQueryData(commandesQueryKeys.detail(commande.id), commande)
      }
    },
  })
}

export function useModifierCommande() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, values }: { id: string; values: CommandeCreateValues }) =>
      modifierMaCommande(id, values),
    onSuccess: (commande) => {
      void queryClient.invalidateQueries({ queryKey: commandesQueryKeys.all })
      void queryClient.invalidateQueries({ queryKey: commandesQueryKeys.detail(commande.id) })
      void queryClient.invalidateQueries({
        queryKey: commandesQueryKeys.historique(commande.id),
      })
    },
  })
}

export function useCommandeAction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, action }: { id: string; action: CommandeActionCode }) =>
      executerActionCommande(id, action),
    onSuccess: (_data, { id }) => {
      void queryClient.invalidateQueries({ queryKey: commandesQueryKeys.all })
      void queryClient.invalidateQueries({ queryKey: commandesQueryKeys.detail(id) })
      void queryClient.invalidateQueries({ queryKey: commandesQueryKeys.historique(id) })
    },
  })
}
