// Hooks partagés entreprise + particulier pour la liste des transactions du
// client connecté (GET /clients/moi/transactions/). C'est le même endpoint que
// celui utilisé par le select de réclamation du formulaire d'incidents.
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { getCurrentClientId } from '@/lib/current-client'
import { useAuthStore } from '@/store'
import {
  getClientTransaction,
  listClientSupports,
  listClientVehicules,
  listMyTransactionsPage,
  listMyTentatives,
  listStations,
  listTypesCarburant,
} from '@/services/transactions'
import type {
  ClientTransactionsFilters,
  MyTransaction,
  Paginated,
  StationOption,
  SupportOption,
  VehiculeOption,
  TypeCarburant,
} from '@/services/transactions'

/** Les référentiels changent peu : on les garde en cache cinq minutes. */
const REFERENTIAL_STALE_TIME = 5 * 60 * 1000

export interface ClientTransactionsQueryOptions {
  page: number
  pageSize: number
  ordering?: string
}

// Préfixe identique à celui du hook `useMyTransactionList` : la liste paginée
// et la liste complète du select incidents peuvent être invalidées ensemble.
const CLIENT_TRANSACTIONS_ROOT = ['client-moi', 'transactions'] as const

export const clientTransactionKeys = {
  all: CLIENT_TRANSACTIONS_ROOT,
  list: (
    filters: ClientTransactionsFilters,
    options: ClientTransactionsQueryOptions,
  ) => [...CLIENT_TRANSACTIONS_ROOT, 'list', filters, options] as const,
  stations: [...CLIENT_TRANSACTIONS_ROOT, 'stations'] as const,
  supports: (clientId: string | null) =>
    [...CLIENT_TRANSACTIONS_ROOT, 'supports', clientId] as const,
  vehicules: (clientId: string | null) =>
    [...CLIENT_TRANSACTIONS_ROOT, 'vehicules', clientId] as const,
  carburants: [...CLIENT_TRANSACTIONS_ROOT, 'carburants'] as const,
}

/**
 * Transactions paginées du client connecté. Seuls `search`, `ordering`, `page`
 * et `page_size` sont transmis : ce sont les paramètres réellement exposés par
 * GET /clients/moi/transactions/. Aucune pagination côté navigateur.
 */
export function useClientTransactions(
  filters: ClientTransactionsFilters,
  options: ClientTransactionsQueryOptions,
) {
  return useQuery<Paginated<MyTransaction>>({
    queryKey: clientTransactionKeys.list(filters, options),
    queryFn: () => listMyTransactionsPage(filters, options),
    placeholderData: keepPreviousData,
  })
}

/** Détail d'une transaction (GET /ventes/transactions/{id}/). */
export function useClientTransactionDetail(id: string | null) {
  return useQuery({
    queryKey: [...clientTransactionKeys.all, 'detail', id],
    queryFn: () => getClientTransaction(id as string),
    enabled: Boolean(id),
  })
}

/** Tentatives enregistrées sur un support (onglet du détail). */
export function useTransactionTentatives(supportId: string | null) {
  return useQuery({
    queryKey: [...clientTransactionKeys.all, 'tentatives', supportId],
    queryFn: () => listMyTentatives(supportId ?? undefined),
    enabled: Boolean(supportId),
  })
}

export interface TransactionFilterOptions {
  carburants: TypeCarburant[]
  stations: StationOption[]
  supports: SupportOption[]
  vehicules: VehiculeOption[]
}

/** Référentiels utilisés par les tables de détail et les anciens écrans. */
export function useTransactionFilterOptions() {
  const clientId = useAuthStore((state) => state.user?.clientId ?? null)

  const carburants = useQuery({
    queryKey: clientTransactionKeys.carburants,
    queryFn: listTypesCarburant,
    staleTime: REFERENTIAL_STALE_TIME,
  })
  const stations = useQuery({
    queryKey: clientTransactionKeys.stations,
    queryFn: listStations,
    staleTime: REFERENTIAL_STALE_TIME,
  })
  const supports = useQuery({
    queryKey: clientTransactionKeys.supports(clientId),
    queryFn: async () => listClientSupports(await getCurrentClientId()),
    staleTime: REFERENTIAL_STALE_TIME,
  })
  const vehicules = useQuery({
    queryKey: clientTransactionKeys.vehicules(clientId),
    queryFn: async () => listClientVehicules(await getCurrentClientId()),
    staleTime: REFERENTIAL_STALE_TIME,
  })

  return {
    carburants: carburants.data ?? [],
    stations: stations.data ?? [],
    supports: supports.data ?? [],
    vehicules: vehicules.data ?? [],
  } satisfies TransactionFilterOptions
}
