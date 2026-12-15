// Mock API: simulates network latency and mutations against local datasets.
import type {
  AffectationConducteur,
  AppNotification,
  AppUser,
  CardOperation,
  Claim,
  ClaimType,
  Client,
  Conducteur,
  ListParams,
  LoyaltyEntry,
  NewsArticle,
  PagedResult,
  ProfilConsommation,
  ReferenceItem,
  Station,
  Support,
  Transaction,
  UserProfile,
  Vehicule,
} from '@/types'
import {
  MOCK_AFFECTATIONS_CONDUCTEUR,
  MOCK_CAMPAIGNS,
  MOCK_CARD_OPERATIONS,
  MOCK_CLAIMS,
  MOCK_CLIENTS,
  MOCK_CONSOLIDATION,
  MOCK_CONDUCTEURS,
  MOCK_KEY_FIGURES,
  MOCK_LOYALTY_HISTORY,
  MOCK_NEWS,
  MOCK_NOTIFICATIONS,
  MOCK_PROFILS_CONSOMMATION,
  MOCK_REWARDS,
  MOCK_STATUTS_SUPPORT,
  MOCK_STATUTS_TRANSACTION,
  MOCK_STATIONS,
  MOCK_SUPPORTS,
  MOCK_TESTIMONIALS,
  MOCK_TYPES_CARBURANT,
  MOCK_TYPES_CLIENT,
  MOCK_TYPES_PLAFOND,
  MOCK_TYPES_SUPPORT,
  MOCK_TRANSACTIONS,
  MOCK_USER,
  MOCK_USERS,
  MOCK_VEHICULES,
} from './data'

const LATENCY = 450

const FUEL_PRICE = 800

// Client connected to the demo session (Transports Ngozi SARL).
const CURRENT_CLIENT_ID = 'cl-ngazi'

function delay<T>(value: T, ms = LATENCY): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), ms))
}

export interface TransactionFilters {
  startDate?: string
  endDate?: string
  station?: string
  support?: number
  minAmount?: number
  maxAmount?: number
  clientId?: string
  page?: number
  pageSize?: number
}

export function applyTransactionFilters(
  transactions: Transaction[],
  filters: TransactionFilters,
): Transaction[] {
  return transactions.filter((tx) => {
    if (filters.startDate && tx.created_at < filters.startDate) return false
    if (filters.endDate && tx.created_at > filters.endDate) return false
    if (filters.station && tx.station_name !== filters.station) return false
    if (filters.support && tx.type_support_id !== filters.support) return false
    if (filters.minAmount !== undefined && tx.montant < filters.minAmount) return false
    if (filters.maxAmount !== undefined && tx.montant > filters.maxAmount) return false
    if (filters.clientId && tx.client_id !== filters.clientId) return false
    return true
  })
}

// -----------------------------------------------------------------------------
// Shared schema (star_energy) resource helpers: pagination, search, sort, CRUD.
// Mirrors the Swagger contract (`page`, `page_size`, `search`, `sort`,
// `no_pagination`) used by every client-domain endpoint.
// -----------------------------------------------------------------------------

export interface ResourceListParams extends ListParams {
  page_size?: number
}

function listResource<T>(
  dataset: T[],
  params: ResourceListParams,
  searchableFields: Array<keyof T & string>,
): PagedResult<T> | T[] {
  let filtered = dataset
  const query = params.search?.trim().toLowerCase()
  if (query) {
    filtered = dataset.filter((item) =>
      searchableFields.some((field) => {
        const value = item[field]
        if (value === null || value === undefined) return false
        return String(value).toLowerCase().includes(query)
      }),
    )
  }

  let sorted = filtered
  if (params.sort) {
    const descending = params.sort.startsWith('-')
    const field = params.sort.replace(/^-/, '') as keyof T & string
    sorted = [...filtered].sort((a, b) => {
      const av = a[field]
      const bv = b[field]
      if (av === null || av === undefined) return 1
      if (bv === null || bv === undefined) return -1
      const cmp = String(av).localeCompare(String(bv), 'fr', { numeric: true })
      return descending ? -cmp : cmp
    })
  }

  if (params.no_pagination) return sorted

  const page = params.page ?? 1
  const pageSize = params.page_size ?? 10
  const start = (page - 1) * pageSize
  return {
    items: sorted.slice(start, start + pageSize),
    total: sorted.length,
    page,
    pageSize,
  }
}

const now = () => new Date().toISOString()

const uuid = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `id-${Date.now()}-${Math.floor(Math.random() * 1e6)}`

interface CrudHandlers<T extends { id: string | number }> {
  list: (params: ResourceListParams) => Promise<PagedResult<T> | T[]>
  get: (id: T['id']) => Promise<T | null>
  create: (payload: Partial<T>) => Promise<T>
  update: (id: T['id'], payload: Partial<T>) => Promise<T | null>
  delete: (id: T['id']) => Promise<{ ok: true; id: T['id'] }>
}

function makeCrud<T extends { id: string | number }>(
  dataset: T[],
  searchableFields: Array<keyof T & string>,
  idFactory: () => T['id'] = uuid as () => T['id'],
  scope?: (item: T) => boolean,
): CrudHandlers<T> {
  const scopedDataset = () => (scope ? dataset.filter(scope) : dataset)
  return {
    list: (params) => delay(listResource(scopedDataset(), params, searchableFields)),
    get: (id) => delay<T | null>(scopedDataset().find((item) => item.id === id) ?? null),
    create: (payload) => {
      const item = { ...(payload as T), id: idFactory(), created_at: now(), updated_at: now() }
      dataset.unshift(item)
      return delay<T>(item)
    },
    update: (id, payload) => {
      const item = scopedDataset().find((entry) => entry.id === id)
      if (!item) return delay<T | null>(null)
      Object.assign(item, payload, { updated_at: now() })
      return delay<T>(item)
    },
    delete: (id) => {
      const index = dataset.findIndex((item) => item.id === id)
      if (index >= 0) dataset.splice(index, 1)
      return delay<{ ok: true; id: T['id'] }>({ ok: true, id })
    },
  }
}

function paginatedList<T extends { id: string | number }>(crud: CrudHandlers<T>) {
  return function list<P extends ResourceListParams>(
    params: P,
  ): Promise<P extends { no_pagination: true } ? T[] : PagedResult<T>> {
    return crud.list(params) as Promise<
      P extends { no_pagination: true } ? T[] : PagedResult<T>
    >
  }
}

const clientsCrud = makeCrud<Client>(MOCK_CLIENTS, ['raison_sociale', 'numero_nif', 'telephone', 'email', 'contact_nom'])
const conducteursCrud = makeCrud<Conducteur>(
  MOCK_CONDUCTEURS,
  ['nom', 'prenom', 'telephone', 'email', 'numero_permis'],
  undefined,
  (c) => c.client_id === CURRENT_CLIENT_ID,
)
const vehiculesCrud = makeCrud<Vehicule>(
  MOCK_VEHICULES,
  ['immatriculation', 'marque', 'modele', 'tag_qr'],
  undefined,
  (v) => v.client_id === CURRENT_CLIENT_ID,
)
const supportsCrud = makeCrud<Support>(
  MOCK_SUPPORTS,
  ['numero_unique', 'qr_code_data'],
  undefined,
  (s) => s.client_id === CURRENT_CLIENT_ID,
)
const profilsCrud = makeCrud<ProfilConsommation>(
  MOCK_PROFILS_CONSOMMATION,
  ['nom'],
  undefined,
  (p) => p.client_id === CURRENT_CLIENT_ID,
)
const affectationsCrud = makeCrud<AffectationConducteur>(
  MOCK_AFFECTATIONS_CONDUCTEUR,
  [],
  () => Math.max(0, ...MOCK_AFFECTATIONS_CONDUCTEUR.map((a) => a.id)) + 1,
  (a) =>
    MOCK_CONDUCTEURS.find((c) => c.id === a.conducteur_id)?.client_id === CURRENT_CLIENT_ID,
)
const usersCrud = makeCrud<AppUser>(MOCK_USERS, ['nom', 'prenom', 'email', 'telephone', 'login'])

const referenceCrud = (dataset: ReferenceItem[]) => ({
  list: () => delay<ReferenceItem[]>(dataset),
  create: (payload: Partial<ReferenceItem>) => {
    const nextId = Math.max(0, ...dataset.map((item) => item.id)) + 1
    const item: ReferenceItem = {
      id: payload.id ?? nextId,
      code: payload.code ?? '',
      description: payload.description ?? null,
      created_at: now(),
      updated_at: now(),
    }
    dataset.push(item)
    return delay<ReferenceItem>(item)
  },
  update: (id: number, payload: Partial<ReferenceItem>) => {
    const item = dataset.find((entry) => entry.id === id)
    if (!item) return delay<ReferenceItem | null>(null)
    Object.assign(item, payload, { updated_at: now() })
    return delay<ReferenceItem>(item)
  },
  delete: (id: number) => {
    const index = dataset.findIndex((item) => item.id === id)
    if (index >= 0) dataset.splice(index, 1)
    return delay<{ ok: true; id: number }>({ ok: true, id })
  },
})

const typesClientCrud = referenceCrud(MOCK_TYPES_CLIENT)
const typesCarburantCrud = referenceCrud(MOCK_TYPES_CARBURANT)
const typesSupportCrud = referenceCrud(MOCK_TYPES_SUPPORT)
const statutsSupportCrud = referenceCrud(MOCK_STATUTS_SUPPORT)
const statutsTransactionCrud = referenceCrud(MOCK_STATUTS_TRANSACTION)
const typesPlafondCrud = referenceCrud(MOCK_TYPES_PLAFOND)

export const mockApi = {
  getUser: () => delay<UserProfile>(MOCK_USER),

  updateProfile: (payload: Partial<UserProfile>) => {
    Object.assign(MOCK_USER, payload)
    return delay<UserProfile>(MOCK_USER)
  },

  changePassword: () => delay<{ ok: true }>({ ok: true }, LATENCY / 2),

  revokeSession: (sessionId: string) =>
    delay<{ ok: true; sessionId: string }>({ ok: true, sessionId }),

  getStations: () => delay<Station[]>(MOCK_STATIONS),

  getTransactions: (filters: TransactionFilters = {}) => {
    const filtered = applyTransactionFilters(MOCK_TRANSACTIONS, {
      clientId: CURRENT_CLIENT_ID,
      ...filters,
    })
    const page = filters.page ?? 1
    const pageSize = filters.pageSize ?? 10
    const start = (page - 1) * pageSize
    return delay<PagedResult<Transaction>>({
      items: filtered.slice(start, start + pageSize),
      total: filtered.length,
      page,
      pageSize,
    })
  },

  getCards: () => delay<Support[]>([]),

  getCardOperations: (supportId: string) =>
    delay<CardOperation[]>(MOCK_CARD_OPERATIONS[supportId] ?? []),

  blockCard: (cardId: string) => {
    const support = MOCK_SUPPORTS.find((s) => s.id === cardId)
    const now = new Date().toISOString()
    if (support) {
      support.statut_support_id = 2
      support.date_blocage = now
      support.motif_blocage = 'Blocage à la demande du client'
      MOCK_CARD_OPERATIONS[cardId] = [
        { id: `op${Date.now()}`, date: now, type: 'blocage', amount: 0, description: 'Carte bloquée à la demande du client' },
        ...(MOCK_CARD_OPERATIONS[cardId] ?? []),
      ]
    }
    return delay<{ ok: true; cardId: string }>({ ok: true, cardId })
  },

  unblockCard: (cardId: string) => {
    const support = MOCK_SUPPORTS.find((s) => s.id === cardId)
    const now = new Date().toISOString()
    if (support) {
      support.statut_support_id = 1
      support.date_blocage = null
      support.motif_blocage = null
      MOCK_CARD_OPERATIONS[cardId] = [
        { id: `op${Date.now()}`, date: now, type: 'deblocage', amount: 0, description: 'Carte débloquée' },
        ...(MOCK_CARD_OPERATIONS[cardId] ?? []),
      ]
    }
    return delay<{ ok: true; cardId: string }>({ ok: true, cardId })
  },

  rechargeCard: (cardId: string, amount: number, mode: string) => {
    const support = MOCK_SUPPORTS.find((s) => s.id === cardId)
    const now = new Date().toISOString()
    if (support) {
      support.solde_montant += amount
      support.solde_volume = (support.solde_volume ?? 0) + Math.round((amount / FUEL_PRICE) * 10) / 10
    }
    MOCK_CARD_OPERATIONS[cardId] = [
      {
        id: `op${Date.now()}`,
        date: now,
        type: 'recharge',
        amount,
        description: `Recharge ${mode}`,
      },
      ...(MOCK_CARD_OPERATIONS[cardId] ?? []),
    ]
    MOCK_NOTIFICATIONS.unshift({
      id: `nt${Date.now()}`,
      type: 'recharge',
      title: 'Recharge effectuée',
      message: `Votre carte ${support?.numero_unique ?? ''} a été rechargée de ${amount} XOF.`,
      date: now,
      read: false,
    })
    return delay<{ ok: true; cardId: string; amount: number; mode: string }>({
      ok: true,
      cardId,
      amount,
      mode,
    })
  },

  transferCard: (fromCardId: string, toCardId: string, amount: number) => {
    const from = MOCK_SUPPORTS.find((s) => s.id === fromCardId)
    const to = MOCK_SUPPORTS.find((s) => s.id === toCardId)
    const now = new Date().toISOString()
    if (from) {
      from.solde_montant -= amount
      from.solde_volume = Math.max(0, (from.solde_volume ?? 0) - Math.round((amount / FUEL_PRICE) * 10) / 10)
    }
    if (to) {
      to.solde_montant += amount
      to.solde_volume = (to.solde_volume ?? 0) + Math.round((amount / FUEL_PRICE) * 10) / 10
    }
    MOCK_CARD_OPERATIONS[fromCardId] = [
      {
        id: `op${Date.now()}`,
        date: now,
        type: 'transfert_sortant',
        amount,
        description: `Transfert vers ${to?.numero_unique ?? toCardId}`,
      },
      ...(MOCK_CARD_OPERATIONS[fromCardId] ?? []),
    ]
    MOCK_CARD_OPERATIONS[toCardId] = [
      {
        id: `op${Date.now()}`,
        date: now,
        type: 'transfert_entrant',
        amount,
        description: `Transfert depuis ${from?.numero_unique ?? fromCardId}`,
      },
      ...(MOCK_CARD_OPERATIONS[toCardId] ?? []),
    ]
    return delay<{ ok: true; fromCardId: string; toCardId: string; amount: number }>({
      ok: true,
      fromCardId,
      toCardId,
      amount,
    })
  },

  getTickets: () =>
    delay<Support[]>(MOCK_SUPPORTS.filter((s) => s.type_support_id === 2 && s.client_id === CURRENT_CLIENT_ID)),

  generateTicket: (payload: {
    amount: number
    beneficiaryName: string
    beneficiaryPhone: string
    validityDays: number
  }) => {
    const now = new Date().toISOString()
    const reference = `SO-TKT-${String(Math.floor(1000 + Math.random() * 9000))}`
    const support: Support = {
      id: `sup${Date.now()}`,
      client_id: CURRENT_CLIENT_ID,
      type_support_id: 2,
      numero_unique: reference,
      qr_code_data: `STAROIL:${reference}`,
      solde_montant: payload.amount,
      solde_volume: Math.round((payload.amount / FUEL_PRICE) * 10) / 10,
      vehicule_id: null,
      profil_consommation_id: null,
      statut_support_id: 1,
      date_emission: now,
      date_expiration: new Date(Date.now() + payload.validityDays * 86400000).toISOString(),
      beneficiaire_nom: payload.beneficiaryName,
      beneficiaire_telephone: payload.beneficiaryPhone,
      est_personnalise: false,
      nb_tentatives_pin: 0,
      created_at: now,
      updated_at: now,
    }
    MOCK_SUPPORTS.unshift(support)
    return delay<Support>(support)
  },

  cancelTicket: (ticketId: string) => {
    const support = MOCK_SUPPORTS.find((s) => s.id === ticketId)
    const now = new Date().toISOString()
    if (support) {
      support.statut_support_id = 3
      support.date_blocage = now
      support.motif_blocage = 'Annulé par le client'
    }
    return delay<{ ok: true; ticketId: string }>({ ok: true, ticketId })
  },

  getLoyaltyHistory: () => delay<LoyaltyEntry[]>(MOCK_LOYALTY_HISTORY),

  getRewards: () => delay(MOCK_REWARDS),

  getCampaigns: () => delay(MOCK_CAMPAIGNS),

  redeemReward: (rewardId: string) => {
    const reward = MOCK_REWARDS.find((r) => r.id === rewardId)
    if (reward) {
      MOCK_USER.loyaltyPoints = Math.max(0, MOCK_USER.loyaltyPoints - reward.cost)
      MOCK_LOYALTY_HISTORY.unshift({
        id: `ly${Date.now()}`,
        date: new Date().toISOString(),
        points: -reward.cost,
        label: reward.name,
      })
    }
    return delay<{ ok: true; rewardId: string }>({ ok: true, rewardId })
  },

  getNotifications: () => delay<AppNotification[]>(MOCK_NOTIFICATIONS),

  markNotificationRead: (id: string) => {
    const notif = MOCK_NOTIFICATIONS.find((n) => n.id === id)
    if (notif) notif.read = true
    return delay<{ ok: true; id: string }>({ ok: true, id })
  },

  markAllNotificationsRead: () => {
    MOCK_NOTIFICATIONS.forEach((n) => {
      n.read = true
    })
    return delay<{ ok: true }>({ ok: true })
  },

  getClaims: () => delay<Claim[]>(MOCK_CLAIMS),

  createClaim: (payload: {
    type: ClaimType
    object: string
    description: string
    transactionId?: string
  }) => {
    const claim: Claim = {
      id: `cl${Date.now()}`,
      reference: `REC-2026-${String(Math.floor(100 + Math.random() * 900))}`,
      type: payload.type,
      object: payload.object,
      description: payload.description,
      status: 'ouverte',
      date: new Date().toISOString(),
      transactionId: payload.transactionId,
      messages: [{ id: `m${Date.now()}`, author: 'client', message: payload.description, date: new Date().toISOString() }],
    }
    MOCK_CLAIMS.unshift(claim)
    return delay<Claim>(claim)
  },

  getNews: () => delay<NewsArticle[]>(MOCK_NEWS),

  getKeyFigures: () => delay(MOCK_KEY_FIGURES),

  getTestimonials: () => delay(MOCK_TESTIMONIALS),

  getConsolidation: () => delay(MOCK_CONSOLIDATION),

  sendOtp: () =>
    delay<{ ok: true; expirySeconds: number }>(
      { ok: true, expirySeconds: 60 },
      LATENCY / 2,
    ),

  verifyOtp: (code: string) =>
    new Promise<{ ok: boolean }>((resolve) =>
      setTimeout(() => resolve({ ok: code === '123456' }), LATENCY / 2),
    ),

  // ---------------------------------------------------------------------------
  // Shared schema resources — clients
  // ---------------------------------------------------------------------------
  getCurrentClient: () =>
    delay<Client>(MOCK_CLIENTS.find((c) => c.id === CURRENT_CLIENT_ID) ?? MOCK_CLIENTS[0]),
  getClients: paginatedList(clientsCrud),
  getClient: (id: string) => clientsCrud.get(id),
  createClient: (payload: Partial<Client>) => clientsCrud.create(payload),
  updateClient: (id: string, payload: Partial<Client>) => clientsCrud.update(id, payload),
  deleteClient: (id: string) => clientsCrud.delete(id),

  // ---------------------------------------------------------------------------
  // Shared schema resources — conducteurs
  // ---------------------------------------------------------------------------
  getConducteurs: paginatedList(conducteursCrud),
  getConducteur: (id: string) => conducteursCrud.get(id),
  createConducteur: (payload: Partial<Conducteur>) =>
    conducteursCrud.create({ ...payload, client_id: CURRENT_CLIENT_ID }),
  updateConducteur: (id: string, payload: Partial<Conducteur>) => conducteursCrud.update(id, payload),
  deleteConducteur: (id: string) => conducteursCrud.delete(id),

  // ---------------------------------------------------------------------------
  // Shared schema resources — véhicules
  // ---------------------------------------------------------------------------
  getVehicules: paginatedList(vehiculesCrud),
  getVehicule: (id: string) => vehiculesCrud.get(id),
  createVehicule: (payload: Partial<Vehicule>) =>
    vehiculesCrud.create({ ...payload, client_id: CURRENT_CLIENT_ID }),
  updateVehicule: (id: string, payload: Partial<Vehicule>) => vehiculesCrud.update(id, payload),
  deleteVehicule: (id: string) => vehiculesCrud.delete(id),

  // ---------------------------------------------------------------------------
  // Shared schema resources — supports
  // ---------------------------------------------------------------------------
  getSupports: paginatedList(supportsCrud),
  getSupport: (id: string) => supportsCrud.get(id),
  createSupport: (payload: Partial<Support>) =>
    supportsCrud.create({ ...payload, client_id: CURRENT_CLIENT_ID }),
  updateSupport: (id: string, payload: Partial<Support>) => supportsCrud.update(id, payload),
  deleteSupport: (id: string) => supportsCrud.delete(id),

  // ---------------------------------------------------------------------------
  // Shared schema resources — profils de consommation
  // ---------------------------------------------------------------------------
  getProfils: paginatedList(profilsCrud),
  getProfil: (id: string) => profilsCrud.get(id),
  createProfil: (payload: Partial<ProfilConsommation>) =>
    profilsCrud.create({ ...payload, client_id: CURRENT_CLIENT_ID }),
  updateProfil: (id: string, payload: Partial<ProfilConsommation>) => profilsCrud.update(id, payload),
  deleteProfil: (id: string) => profilsCrud.delete(id),

  // ---------------------------------------------------------------------------
  // Shared schema resources — affectations conducteur
  // ---------------------------------------------------------------------------
  getAffectations: paginatedList(affectationsCrud),
  createAffectation: (payload: Partial<AffectationConducteur>) => affectationsCrud.create(payload),
  updateAffectation: (id: number, payload: Partial<AffectationConducteur>) => affectationsCrud.update(id, payload),
  deleteAffectation: (id: number) => affectationsCrud.delete(id),

  // ---------------------------------------------------------------------------
  // Shared schema resources — utilisateurs
  // ---------------------------------------------------------------------------
  getUsers: paginatedList(usersCrud),
  getAppUser: (id: string) => usersCrud.get(id),
  createUser: (payload: Partial<AppUser>) => usersCrud.create(payload),
  updateUser: (id: string, payload: Partial<AppUser>) => usersCrud.update(id, payload),
  deleteUser: (id: string) => usersCrud.delete(id),

  // ---------------------------------------------------------------------------
  // Shared schema resources — référentiels (always loaded in full, no_pagination)
  // ---------------------------------------------------------------------------
  getTypesClient: () => typesClientCrud.list(),
  createTypeClient: (payload: Partial<ReferenceItem>) => typesClientCrud.create(payload),
  updateTypeClient: (id: number, payload: Partial<ReferenceItem>) => typesClientCrud.update(id, payload),
  deleteTypeClient: (id: number) => typesClientCrud.delete(id),

  getTypesCarburant: () => typesCarburantCrud.list(),
  createTypeCarburant: (payload: Partial<ReferenceItem>) => typesCarburantCrud.create(payload),
  updateTypeCarburant: (id: number, payload: Partial<ReferenceItem>) => typesCarburantCrud.update(id, payload),
  deleteTypeCarburant: (id: number) => typesCarburantCrud.delete(id),

  getTypesSupport: () => typesSupportCrud.list(),
  createTypeSupport: (payload: Partial<ReferenceItem>) => typesSupportCrud.create(payload),
  updateTypeSupport: (id: number, payload: Partial<ReferenceItem>) => typesSupportCrud.update(id, payload),
  deleteTypeSupport: (id: number) => typesSupportCrud.delete(id),

  getStatutsSupport: () => statutsSupportCrud.list(),
  createStatutSupport: (payload: Partial<ReferenceItem>) => statutsSupportCrud.create(payload),
  updateStatutSupport: (id: number, payload: Partial<ReferenceItem>) => statutsSupportCrud.update(id, payload),
  deleteStatutSupport: (id: number) => statutsSupportCrud.delete(id),

  getStatutsTransaction: () => statutsTransactionCrud.list(),
  createStatutTransaction: (payload: Partial<ReferenceItem>) => statutsTransactionCrud.create(payload),
  updateStatutTransaction: (id: number, payload: Partial<ReferenceItem>) => statutsTransactionCrud.update(id, payload),
  deleteStatutTransaction: (id: number) => statutsTransactionCrud.delete(id),

  getTypesPlafond: () => typesPlafondCrud.list(),
  createTypePlafond: (payload: Partial<ReferenceItem>) => typesPlafondCrud.create(payload),
  updateTypePlafond: (id: number, payload: Partial<ReferenceItem>) => typesPlafondCrud.update(id, payload),
  deleteTypePlafond: (id: number) => typesPlafondCrud.delete(id),
}
