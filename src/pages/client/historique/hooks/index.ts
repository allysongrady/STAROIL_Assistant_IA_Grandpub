// Hooks React Query du module Transactions particulier.
// Le cache suit le même découpage que le module entreprise : liste, détail,
// tentatives liées au support, référentiels carburant/devises.
// + Historique des tickets (GET/POST/PUT/PATCH/DELETE /clients/historique/).
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createTicketHistoryEntry,
  deleteTicketHistoryEntry,
  getTicketHistoryEntry,
  listTicketHistory,
  patchTicketHistoryEntry,
  replaceTicketHistoryEntry,
} from '@/services/historique'
import type { TicketHistoryCreate } from '@/services/historique'
import {
  getMyTransaction,
  listDevises,
  listMyTentatives,
  listMyTransactions,
  listTypesCarburant,
} from '../services'

export const myTransactionQueryKeys = {
  transactions: ['client-moi', 'transactions'] as const,
  transaction: (id: string) => ['client-moi', 'transactions', id] as const,
  tentatives: ['client-moi', 'transactions', 'tentatives'] as const,
  carburants: ['client-moi', 'transactions', 'carburants'] as const,
  devises: ['client-moi', 'transactions', 'devises'] as const,
}

export function useMyTransactionList() {
  return useQuery({ queryKey: myTransactionQueryKeys.transactions, queryFn: listMyTransactions })
}

export function useMyTransactionDetail(id: string | null) {
  return useQuery({
    queryKey: myTransactionQueryKeys.transaction(id ?? ''),
    queryFn: () => getMyTransaction(id!),
    enabled: id !== null && id !== '',
  })
}

export function useMyTentativeList(supportId: string | null) {
  return useQuery({
    queryKey: [...myTransactionQueryKeys.tentatives, supportId],
    queryFn: () => listMyTentatives(supportId ?? undefined),
    enabled: supportId !== null && supportId !== '',
  })
}

export function useMyTypesCarburant() {
  return useQuery({ queryKey: myTransactionQueryKeys.carburants, queryFn: listTypesCarburant })
}

export function useMyDevises() {
  return useQuery({ queryKey: myTransactionQueryKeys.devises, queryFn: listDevises })
}

export const ticketHistoryQueryKeys = {
  list: ['client-moi', 'historique'] as const,
  entry: (id: string) => ['client-moi', 'historique', id] as const,
}

export function useTicketHistoryList() {
  return useQuery({ queryKey: ticketHistoryQueryKeys.list, queryFn: listTicketHistory })
}

export function useTicketHistoryEntry(id: string | null) {
  return useQuery({
    queryKey: ticketHistoryQueryKeys.entry(id ?? ''),
    queryFn: () => getTicketHistoryEntry(id!),
    enabled: id !== null && id !== '',
  })
}

/**
 * Construit le payload d'historique à consigner après une transaction réussie.
 * Appelé avec la référence du ticket utilisé (ou créé) et la transaction source.
 */
export function buildTicketHistoryPayload(input: {
  ticketRef: string
  transactionId?: string | null
  amount?: number | null
  volume?: number | null
  action?: string
}): TicketHistoryCreate {
  return {
    ticket: input.ticketRef,
    transaction: input.transactionId ?? null,
    action: input.action ?? 'utilisation',
    montant: input.amount ?? null,
    volume: input.volume ?? null,
  }
}

/** Création d'une entrée d'historique (typiquement après une transaction). */
export function useCreateTicketHistoryEntry() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: createTicketHistoryEntry,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ticketHistoryQueryKeys.list })
    },
  })
}

/** Remplacement complet d'une entrée (PUT). */
export function useReplaceTicketHistoryEntry(id: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (payload: TicketHistoryCreate) => replaceTicketHistoryEntry(id, payload),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ticketHistoryQueryKeys.list })
      void client.invalidateQueries({ queryKey: ticketHistoryQueryKeys.entry(id) })
    },
  })
}

/** Modification partielle d'une entrée (PATCH). */
export function usePatchTicketHistoryEntry(id: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (payload: Partial<TicketHistoryCreate>) => patchTicketHistoryEntry(id, payload),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ticketHistoryQueryKeys.list })
      void client.invalidateQueries({ queryKey: ticketHistoryQueryKeys.entry(id) })
    },
  })
}

/** Suppression d'une entrée (DELETE). */
export function useDeleteTicketHistoryEntry() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: deleteTicketHistoryEntry,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ticketHistoryQueryKeys.list })
    },
  })
}
