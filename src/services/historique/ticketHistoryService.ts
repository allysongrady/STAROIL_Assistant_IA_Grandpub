// Historique des tickets du client connecté.
//
// Endpoints :
//   GET    /clients/historique/      lister l'historique des tickets
//   POST   /clients/historique/      créer une entrée (après une transaction)
//   GET    /clients/historique/{id}/ consulter une entrée
//   PUT    /clients/historique/{id}/ remplacer une entrée
//   PATCH  /clients/historique/{id}/ modifier partiellement une entrée
//   DELETE /clients/historique/{id}/ supprimer une entrée
//
// `apiClient` préfixe déjà avec /api/v1 (voir config/env), d'où les chemins
// relatifs ci-dessous.
import { apiClient } from '@/lib'

export interface TicketHistoryEntry {
  id: string
  /** Référence du ticket concerné. */
  ticketRef: string
  /** Action consignee (creation, utilisation, annulation, …). */
  action: string
  /** Libellé lisible de l'action, si fourni par le backend. */
  actionLabel?: string | null
  amount?: number | null
  volume?: number | null
  station?: string | null
  date: string
  comment?: string | null
  status?: string | null
}

export interface TicketHistoryCreate {
  ticket: string
  transaction?: string | null
  action?: string
  montant?: number | null
  volume?: number | null
  commentaire?: string | null
}

export type TicketHistoryPatch = Partial<TicketHistoryCreate>

// Forme brute renvoyée par le backend (DRF) — tolérante : les noms exacts
// sont normalisés dans `toTicketHistoryEntry`.
interface RawTicketHistoryEntry {
  id: string | number
  ticket?: string | null
  ticket_ref?: string | null
  ticket_reference?: string | null
  reference?: string | null
  action?: string | null
  type?: string | null
  event?: string | null
  action_display?: string | null
  libelle?: string | null
  label?: string | null
  montant?: number | string | null
  amount?: number | string | null
  volume?: number | string | null
  station?: string | null
  station_display?: string | null
  station_nom?: string | null
  date?: string | null
  created_at?: string | null
  date_creation?: string | null
  commentaire?: string | null
  comment?: string | null
  note?: string | null
  statut?: string | null
  status?: string | null
}

function toFiniteNumber(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function toTicketHistoryEntry(raw: RawTicketHistoryEntry): TicketHistoryEntry {
  return {
    id: String(raw.id),
    ticketRef: raw.ticket ?? raw.ticket_ref ?? raw.ticket_reference ?? raw.reference ?? '',
    action: raw.action ?? raw.type ?? raw.event ?? '',
    actionLabel: raw.action_display ?? raw.libelle ?? raw.label ?? null,
    amount: toFiniteNumber(raw.montant ?? raw.amount),
    volume: toFiniteNumber(raw.volume),
    station: raw.station ?? raw.station_display ?? raw.station_nom ?? null,
    date: raw.date ?? raw.created_at ?? raw.date_creation ?? new Date().toISOString(),
    comment: raw.commentaire ?? raw.comment ?? raw.note ?? null,
    status: raw.statut ?? raw.status ?? null,
  }
}

type RawTicketHistoryList = RawTicketHistoryEntry[] | Record<string, unknown>

function unwrapList(data: RawTicketHistoryList): RawTicketHistoryEntry[] {
  const pick = (value: unknown): RawTicketHistoryEntry[] =>
    Array.isArray(value) ? (value.filter(isRecord) as unknown as RawTicketHistoryEntry[]) : []
  if (Array.isArray(data)) return pick(data)
  if (!isRecord(data)) return []
  return pick(data.results ?? data.data ?? data.items)
}

export async function listTicketHistory(): Promise<TicketHistoryEntry[]> {
  const { data } = await apiClient.get<RawTicketHistoryList>('/clients/historique/', {
    params: { no_pagination: true },
  })
  return unwrapList(data).map(toTicketHistoryEntry)
}

export async function getTicketHistoryEntry(id: string): Promise<TicketHistoryEntry> {
  const { data } = await apiClient.get<RawTicketHistoryEntry>(`/clients/historique/${id}/`)
  return toTicketHistoryEntry(data)
}

export async function createTicketHistoryEntry(payload: TicketHistoryCreate): Promise<TicketHistoryEntry> {
  const { data } = await apiClient.post<RawTicketHistoryEntry>('/clients/historique/', payload)
  return toTicketHistoryEntry(data)
}

export async function replaceTicketHistoryEntry(
  id: string,
  payload: TicketHistoryCreate,
): Promise<TicketHistoryEntry> {
  const { data } = await apiClient.put<RawTicketHistoryEntry>(`/clients/historique/${id}/`, payload)
  return toTicketHistoryEntry(data)
}

export async function patchTicketHistoryEntry(
  id: string,
  payload: Partial<TicketHistoryCreate>,
): Promise<TicketHistoryEntry> {
  const { data } = await apiClient.patch<RawTicketHistoryEntry>(`/clients/historique/${id}/`, payload)
  return toTicketHistoryEntry(data)
}

export async function deleteTicketHistoryEntry(id: string): Promise<void> {
  await apiClient.delete(`/clients/historique/${id}/`)
}
