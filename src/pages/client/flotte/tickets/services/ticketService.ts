import { apiClient } from '@/lib'
import { getCurrentClientId } from '@/lib/current-client'
import {
  emptyTicketForm,
  type Ticket,
  type TicketFilters,
  type TicketFormValues,
} from '../types'

// Endpoints pour les tickets (mêmes endpoints que pour l'entreprise)
const BASE_TICKETS = '/clients/tickets/'

interface Paginated<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

function normalize<T>(data: T[] | Paginated<T>): Paginated<T> {
  if (Array.isArray(data)) {
    return { count: data.length, next: null, previous: null, results: data }
  }
  return data
}

function toPayload(values: TicketFormValues): Record<string, unknown> {
  return {
    reference: values.reference.trim(),
    vehicule: values.vehicule || null,
  }
}

export async function listTickets(filters: TicketFilters = {}): Promise<Paginated<Ticket>> {
  const clientId = await getCurrentClientId()
  const { data } = await apiClient.get<Ticket[] | Paginated<Ticket>>(BASE_TICKETS, {
    params: { ...filters, client: clientId },
  })
  return normalize<Ticket>(data)
}

export async function getTicket(id: string): Promise<Ticket> {
  const { data } = await apiClient.get<Ticket>(`${BASE_TICKETS}${id}/`)
  return data
}

export async function createTicket(values: TicketFormValues): Promise<Ticket> {
  const clientId = await getCurrentClientId()
  const { data } = await apiClient.post<Ticket>(BASE_TICKETS, {
    ...toPayload(values),
    client: clientId,
  })
  return data
}

export async function updateTicket(
  id: string,
  values: Partial<TicketFormValues>,
): Promise<Ticket> {
  await getTicket(id)
  const { data } = await apiClient.patch<Ticket>(
    `${BASE_TICKETS}${id}/`,
    toPayload({ ...emptyTicketForm, ...values }),
  )
  return data
}

export async function deleteTicket(id: string): Promise<void> {
  await getTicket(id)
  await apiClient.delete(`${BASE_TICKETS}${id}/`)
}

export async function assignTicketToVehicle(
  ticketId: string,
  vehiculeId: string | null,
): Promise<Ticket> {
  await getTicket(ticketId)
  const { data } = await apiClient.patch<Ticket>(`${BASE_TICKETS}${ticketId}/`, {
    vehicule: vehiculeId,
  })
  return data
}
