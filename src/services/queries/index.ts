// React Query hooks: one per resource, with cache invalidation after mutations.
import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { getCurrentUser, updateCurrentUser } from '@/pages/auth/login/services'
import { mockApi, type ResourceListParams, type TransactionFilters } from '@/services/mock'
import { listMyNotifications, listNotificationStatuses, markAllMyNotificationsRead, type NotificationListFilters } from '@/services/notifications'
import { createIncident, listPompesByStation, type TicketCreatePayload } from '@/services/incidents'
import {
  createCustomerClaim,
  deleteCustomerClaim,
  listCustomerClaims,
  patchCustomerClaim,
} from '@/services/reclamations'
import type { CustomerClaimCreate, CustomerClaimPatch } from '@/services/reclamations'
import { listReseauStations } from '@/services/reseau'
import { getReclamationStats } from '@/services/reclamations/reclamationStats'
import {
  createClientSupport,
  getClientSupport,
  listClientSupports,
  listStatutsSupport,
  listTypesSupport,
  type ClientSupportPayload,
} from '@/services/supports'
import {
  getMyDashboard,
  listMyReclamations,
  listMySupports,
  type DashboardPeriode,
} from '@/services/tableau-de-bord'
import { useAuthStore } from '@/store'
import type {
  AffectationConducteur,
  AppUser,
  Client,
  Conducteur,
  ProfilConsommation,
  Support,
  Vehicule,
} from '@/types'

export const queryKeys = {
  user: ['user'] as const,
  stations: ['stations'] as const,
  reseauStations: ['reseau-stations'] as const,
  customerClaims: ['reclamations-client'] as const,
  transactions: (filters: TransactionFilters) => ['transactions', filters] as const,
  cards: ['cards'] as const,
  cardOperations: (cardId: string) => ['card-operations', cardId] as const,
  tickets: ['tickets'] as const,
  loyalty: ['loyalty'] as const,
  rewards: ['rewards'] as const,
  campaigns: ['campaigns'] as const,
  notifications: ['notifications'] as const,
  claims: ['claims'] as const,
  news: ['news'] as const,
  keyFigures: ['key-figures'] as const,
  testimonials: ['testimonials'] as const,
  consolidation: ['consolidation'] as const,
  clients: (params: ResourceListParams) => ['clients', params] as const,
  client: (id: string) => ['clients', { id }] as const,
  conducteurs: (params: ResourceListParams) => ['conducteurs', params] as const,
  conducteur: (id: string) => ['conducteurs', { id }] as const,
  vehicules: (params: ResourceListParams) => ['vehicules', params] as const,
  vehicule: (id: string) => ['vehicules', { id }] as const,
  supports: (params: ResourceListParams) => ['supports', params] as const,
  support: (id: string) => ['supports', { id }] as const,
  profils: (params: ResourceListParams) => ['profils', params] as const,
  profil: (id: string) => ['profils', { id }] as const,
  affectations: (params: ResourceListParams) => ['affectations', params] as const,
  appUsers: (params: ResourceListParams) => ['app-users', params] as const,
  appUser: (id: string) => ['app-users', { id }] as const,
  currentClient: ['current-client'] as const,
  myDashboard: (periode: DashboardPeriode) => ['my-dashboard', periode] as const,
  mySupports: ['my-supports'] as const,
  myReclamations: ['my-reclamations'] as const,
  clientSupports: ['client-supports'] as const,
  clientSupport: (id: string) => ['client-supports', { id }] as const,
  typesSupportRef: ['types-support-ref'] as const,
  statutsSupportRef: ['statuts-support-ref'] as const,
  typesClient: ['types-client'] as const,
  typesCarburant: ['types-carburant'] as const,
  typesSupport: ['types-support'] as const,
  statutsSupport: ['statuts-support'] as const,
  statutsTransaction: ['statuts-transaction'] as const,
  typesPlafond: ['types-plafond'] as const,
}

export function useUser() {
  const authUser = useAuthStore((state) => state.user)
  const hasAccessToken = useAuthStore((state) => Boolean(state.accessToken))

  return useQuery({
    queryKey: queryKeys.user,
    queryFn: async () => {
      const currentUser = await getCurrentUser()
      useAuthStore.getState().setUser(currentUser)
      return currentUser
    },
    enabled: hasAccessToken,
    initialData: authUser ?? undefined,
    initialDataUpdatedAt: 0,
    // Fresh for 60s: every mounted `useUser()` observer used to refetch on
    // mount (`staleTime: 0` + `refetchOnMount: 'always'`), which re-fired
    // `/users/me/` + the client-type lookup on each navigation and unmounted
    // the subtree behind loader gates. Explicit invalidations still refetch.
    staleTime: 60_000,
  })
}

// Editable fields of the authenticated user (PATCH /authentication/users/{id}/).
export interface UpdateCurrentUserPayload {
  firstName: string
  lastName: string
  email: string
  phone?: string
}

export function useUpdateProfile() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (payload: UpdateCurrentUserPayload) => updateCurrentUser(payload),
    onSuccess: (user) => {
      client.setQueryData(queryKeys.user, user)
      useAuthStore.getState().setUser(user)
      void client.invalidateQueries({ queryKey: queryKeys.user })
    },
  })
}

export function useStations() {
  return useQuery({ queryKey: queryKeys.stations, queryFn: mockApi.getStations })
}

export function useReseauStations() {
  return useQuery({ queryKey: queryKeys.reseauStations, queryFn: listReseauStations })
}

export function useCustomerClaims() {
  return useQuery({ queryKey: queryKeys.customerClaims, queryFn: () => listCustomerClaims() })
}

export function useReclamationStats(period: '7d' | '30d' | '90d') {
  return useQuery({
    queryKey: ['customer-reclamation-stats', period],
    queryFn: () => getReclamationStats(period),
    placeholderData: (previousData) => previousData,
  })
}

export function useIncidentPompes(stationId: string) {
  return useQuery({ queryKey: ['incidents', 'pompes', stationId], queryFn: () => listPompesByStation(stationId), enabled: Boolean(stationId.trim()) })
}

export function useCreateIncident() {
  const client = useQueryClient()
  return useMutation({ mutationFn: (payload: TicketCreatePayload) => createIncident(payload), onSuccess: () => void client.invalidateQueries({ queryKey: ['incidents'] }) })
}

export function useCreateCustomerClaim() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (payload: CustomerClaimCreate) => createCustomerClaim(payload),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: queryKeys.customerClaims })
    },
  })
}

export function usePatchCustomerClaim() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: CustomerClaimPatch }) =>
      patchCustomerClaim(id, payload),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: queryKeys.customerClaims })
    },
  })
}

export function useDeleteCustomerClaim() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteCustomerClaim(id),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: queryKeys.customerClaims })
    },
  })
}

export function useTransactions(filters: TransactionFilters) {
  return useQuery({
    queryKey: queryKeys.transactions(filters),
    queryFn: () => mockApi.getTransactions(filters),
  })
}

export function useCards() {
  return useQuery({ queryKey: queryKeys.cards, queryFn: mockApi.getCards })
}

export function useCardOperations(cardId: string) {
  return useQuery({
    queryKey: queryKeys.cardOperations(cardId),
    queryFn: () => mockApi.getCardOperations(cardId),
  })
}

export function useTickets() {
  return useQuery({ queryKey: queryKeys.tickets, queryFn: mockApi.getTickets })
}

export function useLoyaltyHistory() {
  return useQuery({
    queryKey: queryKeys.loyalty,
    queryFn: mockApi.getLoyaltyHistory,
  })
}

export function useRewards() {
  return useQuery({ queryKey: queryKeys.rewards, queryFn: mockApi.getRewards })
}

export function useCampaigns() {
  return useQuery({ queryKey: queryKeys.campaigns, queryFn: mockApi.getCampaigns })
}

export function useNotifications(filters: NotificationListFilters = {}) {
  return useQuery({
    queryKey: [...queryKeys.notifications, filters],
    queryFn: () => listMyNotifications(filters),
  })
}

export function useNotificationStatuses() {
  return useQuery({ queryKey: ['notification-statuses'], queryFn: listNotificationStatuses })
}

export function useClaims() {
  return useQuery({ queryKey: queryKeys.claims, queryFn: mockApi.getClaims })
}

export function useNews() {
  return useQuery({ queryKey: queryKeys.news, queryFn: mockApi.getNews })
}

export function useKeyFigures() {
  return useQuery({ queryKey: queryKeys.keyFigures, queryFn: mockApi.getKeyFigures })
}

export function useTestimonials() {
  return useQuery({ queryKey: queryKeys.testimonials, queryFn: mockApi.getTestimonials })
}

export function useConsolidation() {
  return useQuery({ queryKey: queryKeys.consolidation, queryFn: mockApi.getConsolidation })
}

// -----------------------------------------------------------------------------
// Espace client — données réelles « moi » (particulier et entreprise)
// -----------------------------------------------------------------------------

export function useMyDashboard(periode: DashboardPeriode) {
  return useQuery({
    queryKey: queryKeys.myDashboard(periode),
    queryFn: () => getMyDashboard(periode),
  })
}

export function useMySupports() {
  return useQuery({ queryKey: queryKeys.mySupports, queryFn: listMySupports })
}

// Supports du client connecté via les endpoints back-office
// (/clients/supports/) — même payload que le back-office, cloisonné au
// compte du jeton.
export function useClientSupports() {
  return useQuery({ queryKey: queryKeys.clientSupports, queryFn: listClientSupports })
}

export function useClientSupport(id: string | null | undefined) {
  return useQuery({
    queryKey: queryKeys.clientSupport(id ?? ''),
    queryFn: () => getClientSupport(id!),
    enabled: Boolean(id),
  })
}

export function useTypesSupportRef() {
  return useQuery({ queryKey: queryKeys.typesSupportRef, queryFn: listTypesSupport })
}

export function useStatutsSupportRef() {
  return useQuery({ queryKey: queryKeys.statutsSupportRef, queryFn: listStatutsSupport })
}

/** POST /clients/supports/ — ticket électronique créé depuis une carte. */
export function useCreateClientSupport() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (payload: ClientSupportPayload) => createClientSupport(payload),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.clientSupports }),
        client.invalidateQueries({ queryKey: queryKeys.supports({}) }),
      ])
    },
  })
}

export function useMyReclamations() {
  return useQuery({ queryKey: queryKeys.myReclamations, queryFn: listMyReclamations })
}

export function useBlockCard() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (cardId: string) => mockApi.blockCard(cardId),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: queryKeys.cards })
      void client.invalidateQueries({ queryKey: queryKeys.cardOperations('') })
      void client.invalidateQueries({ queryKey: queryKeys.supports({}) })
    },
  })
}

export function useUnblockCard() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (cardId: string) => mockApi.unblockCard(cardId),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: queryKeys.cards })
      void client.invalidateQueries({ queryKey: queryKeys.supports({}) })
    },
  })
}

export function useRechargeCard() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (payload: { cardId: string; amount: number; mode: string }) =>
      mockApi.rechargeCard(payload.cardId, payload.amount, payload.mode),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: queryKeys.cards })
      void client.invalidateQueries({ queryKey: queryKeys.notifications })
      void client.invalidateQueries({ queryKey: queryKeys.user })
      void client.invalidateQueries({ queryKey: queryKeys.supports({}) })
    },
  })
}

export function useTransferCard() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (payload: { fromCardId: string; toCardId: string; amount: number }) =>
      mockApi.transferCard(payload.fromCardId, payload.toCardId, payload.amount),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: queryKeys.cards })
      void client.invalidateQueries({ queryKey: queryKeys.supports({}) })
    },
  })
}

export function useGenerateTicket() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: mockApi.generateTicket,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: queryKeys.tickets })
      void client.invalidateQueries({ queryKey: queryKeys.supports({}) })
    },
  })
}

export function useCancelTicket() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (ticketId: string) => mockApi.cancelTicket(ticketId),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: queryKeys.tickets })
      void client.invalidateQueries({ queryKey: queryKeys.supports({}) })
    },
  })
}

export function useRedeemReward() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (rewardId: string) => mockApi.redeemReward(rewardId),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: queryKeys.rewards })
      void client.invalidateQueries({ queryKey: queryKeys.loyalty })
      void client.invalidateQueries({ queryKey: queryKeys.user })
    },
  })
}

// Pas d'endpoint unitaire « marquer comme lue » côté backend : seule
// l'action globale est exposée (POST …/tout-marquer-lu/).
export function useMarkAllNotificationsRead() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: () => markAllMyNotificationsRead(),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: queryKeys.notifications })
    },
  })
}

export function useCreateClaim() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: mockApi.createClaim,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: queryKeys.claims })
      void client.invalidateQueries({ queryKey: queryKeys.notifications })
    },
  })
}

// -----------------------------------------------------------------------------
// Shared schema resources — référentiels (loaded in full via no_pagination)
// -----------------------------------------------------------------------------

export function useTypesClient() {
  return useQuery({ queryKey: queryKeys.typesClient, queryFn: mockApi.getTypesClient })
}

export function useTypesCarburant() {
  return useQuery({ queryKey: queryKeys.typesCarburant, queryFn: mockApi.getTypesCarburant })
}

export function useTypesSupport() {
  return useQuery({ queryKey: queryKeys.typesSupport, queryFn: mockApi.getTypesSupport })
}

export function useStatutsSupport() {
  return useQuery({ queryKey: queryKeys.statutsSupport, queryFn: mockApi.getStatutsSupport })
}

export function useStatutsTransaction() {
  return useQuery({ queryKey: queryKeys.statutsTransaction, queryFn: mockApi.getStatutsTransaction })
}

export function useTypesPlafond() {
  return useQuery({ queryKey: queryKeys.typesPlafond, queryFn: mockApi.getTypesPlafond })
}

// -----------------------------------------------------------------------------
// Shared schema resources — clients
// -----------------------------------------------------------------------------

export function useClients<P extends ResourceListParams = ResourceListParams>(params: P = {} as P) {
  return useQuery({
    queryKey: queryKeys.clients(params),
    queryFn: () => mockApi.getClients(params),
  })
}

export function useClient(id: string) {
  return useQuery({
    queryKey: queryKeys.client(id),
    queryFn: () => mockApi.getClient(id),
    enabled: Boolean(id),
  })
}

export function useCreateClient() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (payload: Partial<Client>) => mockApi.createClient(payload),
    onSuccess: () => void client.invalidateQueries({ queryKey: queryKeys.clients({}) }),
  })
}

export function useUpdateClient() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<Client> }) =>
      mockApi.updateClient(id, payload),
    onSuccess: (updated) => {
      if (!updated) return
      void client.invalidateQueries({ queryKey: queryKeys.clients({}) })
      void client.invalidateQueries({ queryKey: queryKeys.client(updated.id) })
    },
  })
}

export function useDeleteClient() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => mockApi.deleteClient(id),
    onSuccess: () => {
      for (const key of [
        queryKeys.clients({}),
        queryKeys.conducteurs({}),
        queryKeys.vehicules({}),
        queryKeys.supports({}),
        queryKeys.profils({}),
        queryKeys.affectations({}),
      ]) {
        void client.invalidateQueries({ queryKey: key })
      }
    },
  })
}

// -----------------------------------------------------------------------------
// Shared schema resources — conducteurs
// -----------------------------------------------------------------------------

export function useConducteurs<P extends ResourceListParams = ResourceListParams>(params: P = {} as P) {
  return useQuery({
    queryKey: queryKeys.conducteurs(params),
    queryFn: () => mockApi.getConducteurs(params),
  })
}

export function useConducteur(id: string) {
  return useQuery({
    queryKey: queryKeys.conducteur(id),
    queryFn: () => mockApi.getConducteur(id),
    enabled: Boolean(id),
  })
}

export function useCreateConducteur() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (payload: Partial<Conducteur>) => mockApi.createConducteur(payload),
    onSuccess: () => void client.invalidateQueries({ queryKey: queryKeys.conducteurs({}) }),
  })
}

export function useUpdateConducteur() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<Conducteur> }) =>
      mockApi.updateConducteur(id, payload),
    onSuccess: (updated) => {
      if (!updated) return
      void client.invalidateQueries({ queryKey: queryKeys.conducteurs({}) })
      void client.invalidateQueries({ queryKey: queryKeys.conducteur(updated.id) })
      void client.invalidateQueries({ queryKey: queryKeys.affectations({}) })
    },
  })
}

export function useDeleteConducteur() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => mockApi.deleteConducteur(id),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: queryKeys.conducteurs({}) })
      void client.invalidateQueries({ queryKey: queryKeys.affectations({}) })
    },
  })
}

// -----------------------------------------------------------------------------
// Shared schema resources — véhicules
// -----------------------------------------------------------------------------

export function useVehicules<P extends ResourceListParams = ResourceListParams>(params: P = {} as P) {
  return useQuery({
    queryKey: queryKeys.vehicules(params),
    queryFn: () => mockApi.getVehicules(params),
  })
}

export function useVehicule(id: string) {
  return useQuery({
    queryKey: queryKeys.vehicule(id),
    queryFn: () => mockApi.getVehicule(id),
    enabled: Boolean(id),
  })
}

export function useCreateVehicule() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (payload: Partial<Vehicule>) => mockApi.createVehicule(payload),
    onSuccess: () => void client.invalidateQueries({ queryKey: queryKeys.vehicules({}) }),
  })
}

export function useUpdateVehicule() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<Vehicule> }) =>
      mockApi.updateVehicule(id, payload),
    onSuccess: (updated) => {
      if (!updated) return
      void client.invalidateQueries({ queryKey: queryKeys.vehicules({}) })
      void client.invalidateQueries({ queryKey: queryKeys.vehicule(updated.id) })
      void client.invalidateQueries({ queryKey: queryKeys.affectations({}) })
      void client.invalidateQueries({ queryKey: queryKeys.supports({}) })
    },
  })
}

export function useDeleteVehicule() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => mockApi.deleteVehicule(id),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: queryKeys.vehicules({}) })
      void client.invalidateQueries({ queryKey: queryKeys.affectations({}) })
      void client.invalidateQueries({ queryKey: queryKeys.supports({}) })
    },
  })
}

// -----------------------------------------------------------------------------
// Shared schema resources — supports
// -----------------------------------------------------------------------------

export function useSupports<P extends ResourceListParams = ResourceListParams>(params: P = {} as P) {
  return useQuery({
    queryKey: queryKeys.supports(params),
    queryFn: () => mockApi.getSupports(params),
  })
}

export function useSupport(id: string) {
  return useQuery({
    queryKey: queryKeys.support(id),
    queryFn: () => mockApi.getSupport(id),
    enabled: Boolean(id),
  })
}

export function useCreateSupport() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (payload: Partial<Support>) => mockApi.createSupport(payload),
    onSuccess: () => void client.invalidateQueries({ queryKey: queryKeys.supports({}) }),
  })
}

export function useUpdateSupport() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<Support> }) =>
      mockApi.updateSupport(id, payload),
    onSuccess: (updated) => {
      if (!updated) return
      void client.invalidateQueries({ queryKey: queryKeys.supports({}) })
      void client.invalidateQueries({ queryKey: queryKeys.support(updated.id) })
    },
  })
}

export function useDeleteSupport() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => mockApi.deleteSupport(id),
    onSuccess: () => void client.invalidateQueries({ queryKey: queryKeys.supports({}) }),
  })
}

// -----------------------------------------------------------------------------
// Shared schema resources — profils de consommation
// -----------------------------------------------------------------------------

export function useProfils<P extends ResourceListParams = ResourceListParams>(params: P = {} as P) {
  return useQuery({
    queryKey: queryKeys.profils(params),
    queryFn: () => mockApi.getProfils(params),
  })
}

export function useProfil(id: string) {
  return useQuery({
    queryKey: queryKeys.profil(id),
    queryFn: () => mockApi.getProfil(id),
    enabled: Boolean(id),
  })
}

export function useCreateProfil() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (payload: Partial<ProfilConsommation>) => mockApi.createProfil(payload),
    onSuccess: () => void client.invalidateQueries({ queryKey: queryKeys.profils({}) }),
  })
}

export function useUpdateProfil() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<ProfilConsommation> }) =>
      mockApi.updateProfil(id, payload),
    onSuccess: (updated) => {
      if (!updated) return
      void client.invalidateQueries({ queryKey: queryKeys.profils({}) })
      void client.invalidateQueries({ queryKey: queryKeys.profil(updated.id) })
      void client.invalidateQueries({ queryKey: queryKeys.vehicules({}) })
      void client.invalidateQueries({ queryKey: queryKeys.supports({}) })
    },
  })
}

export function useDeleteProfil() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => mockApi.deleteProfil(id),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: queryKeys.profils({}) })
      void client.invalidateQueries({ queryKey: queryKeys.vehicules({}) })
      void client.invalidateQueries({ queryKey: queryKeys.supports({}) })
    },
  })
}

// -----------------------------------------------------------------------------
// Shared schema resources — affectations conducteur
// -----------------------------------------------------------------------------

export function useAffectations<P extends ResourceListParams = ResourceListParams>(params: P = {} as P) {
  return useQuery({
    queryKey: queryKeys.affectations(params),
    queryFn: () => mockApi.getAffectations(params),
  })
}

export function useCreateAffectation() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (payload: Partial<AffectationConducteur>) => mockApi.createAffectation(payload),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: queryKeys.affectations({}) })
      void client.invalidateQueries({ queryKey: queryKeys.conducteurs({}) })
      void client.invalidateQueries({ queryKey: queryKeys.vehicules({}) })
    },
  })
}

export function useUpdateAffectation() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: Partial<AffectationConducteur> }) =>
      mockApi.updateAffectation(id, payload),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: queryKeys.affectations({}) })
      void client.invalidateQueries({ queryKey: queryKeys.conducteurs({}) })
      void client.invalidateQueries({ queryKey: queryKeys.vehicules({}) })
    },
  })
}

export function useDeleteAffectation() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => mockApi.deleteAffectation(id),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: queryKeys.affectations({}) })
      void client.invalidateQueries({ queryKey: queryKeys.conducteurs({}) })
      void client.invalidateQueries({ queryKey: queryKeys.vehicules({}) })
    },
  })
}

// -----------------------------------------------------------------------------
// Shared schema resources — client connecté (mon entreprise)
// -----------------------------------------------------------------------------

export function useCurrentClient() {
  return useQuery({ queryKey: queryKeys.currentClient, queryFn: mockApi.getCurrentClient })
}

// -----------------------------------------------------------------------------
// Shared schema resources — utilisateurs
// -----------------------------------------------------------------------------

export function useUsers<P extends ResourceListParams = ResourceListParams>(params: P = {} as P) {
  return useQuery({
    queryKey: queryKeys.appUsers(params),
    queryFn: () => mockApi.getUsers(params),
  })
}

export function useAppUser(id: string) {
  return useQuery({
    queryKey: queryKeys.appUser(id),
    queryFn: () => mockApi.getAppUser(id),
    enabled: Boolean(id),
  })
}

export function useCreateUser() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (payload: Partial<AppUser>) => mockApi.createUser(payload),
    onSuccess: () => void client.invalidateQueries({ queryKey: queryKeys.appUsers({}) }),
  })
}

export function useUpdateUser() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<AppUser> }) =>
      mockApi.updateUser(id, payload),
    onSuccess: (updated) => {
      if (!updated) return
      void client.invalidateQueries({ queryKey: queryKeys.appUsers({}) })
      void client.invalidateQueries({ queryKey: queryKeys.appUser(updated.id) })
    },
  })
}

export function useDeleteUser() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => mockApi.deleteUser(id),
    onSuccess: () => void client.invalidateQueries({ queryKey: queryKeys.appUsers({}) }),
  })
}
