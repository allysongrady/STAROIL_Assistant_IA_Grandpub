// Types pour les tickets du module flotte particulier
export interface Ticket {
  id: string
  reference: string
  vehicule: string | null
  vehicule_display: string | null
  statut: string
  statut_display: string
  solde: number
  created_at: string
  updated_at: string
}

export interface TicketFormValues {
  reference: string
  vehicule: string | null
}

export interface TicketFilters {
  search?: string
  vehicule?: string | null
  statut?: string | null
  ordering?: string
  page?: number
  page_size?: number
}

export const emptyTicketForm: TicketFormValues = {
  reference: '',
  vehicule: null,
}
