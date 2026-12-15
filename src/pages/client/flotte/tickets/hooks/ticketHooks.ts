import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/store'
import type { TicketFilters, TicketFormValues } from '../types'
import {
  assignTicketToVehicle,
  createTicket,
  deleteTicket,
  getTicket,
  listTickets,
  updateTicket,
} from '../services'
import { listVehicules } from '../../vehicles/services'
import type { VehiculeFilters } from '../../vehicles/types'

export const ticketQueryKeys = {
  all: ['tickets'] as const,
  list: (filters: TicketFilters, clientId?: string | null) =>
    ['tickets', 'list', clientId, filters] as const,
  detail: (id: string) => ['tickets', 'detail', id] as const,
}

export function useTicketList(filters: TicketFilters = {}) {
  const clientId = useAuthStore((state) => state.user?.clientId)
  return useQuery({
    queryKey: ticketQueryKeys.list(filters, clientId),
    queryFn: () => listTickets(filters),
  })
}

export function useTicketDetail(id: string | null) {
  const clientId = useAuthStore((state) => state.user?.clientId)
  return useQuery({
    queryKey: [...ticketQueryKeys.detail(id ?? ''), clientId],
    queryFn: () => getTicket(id as string),
    enabled: Boolean(id),
  })
}

export function useCreateTicket() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (values: TicketFormValues) => createTicket(values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ticketQueryKeys.all })
    },
  })
}

export function useUpdateTicket() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, values }: { id: string; values: Partial<TicketFormValues> }) =>
      updateTicket(id, values),
    onSuccess: (_data, { id }) => {
      queryClient.invalidateQueries({ queryKey: ticketQueryKeys.all })
      queryClient.invalidateQueries({ queryKey: ticketQueryKeys.detail(id) })
    },
  })
}

export function useAssignTicketToVehicle() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ ticketId, vehiculeId }: { ticketId: string; vehiculeId: string | null }) =>
      assignTicketToVehicle(ticketId, vehiculeId),
    onSuccess: (_data, { ticketId }) => {
      queryClient.invalidateQueries({ queryKey: ticketQueryKeys.all })
      queryClient.invalidateQueries({ queryKey: ticketQueryKeys.detail(ticketId) })
    },
  })
}

export function useDeleteTicket() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteTicket(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ticketQueryKeys.all })
    },
  })
}

export function useVehiculeList(filters: VehiculeFilters = {}) {
  const clientId = useAuthStore((state) => state.user?.clientId)
  return useQuery({
    queryKey: ['vehicules', 'list', clientId, filters],
    queryFn: () => listVehicules(filters),
  })
}
