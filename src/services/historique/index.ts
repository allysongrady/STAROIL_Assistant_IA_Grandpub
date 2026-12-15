// Barrel file: ticket history (historique) services.
export {
  createTicketHistoryEntry,
  deleteTicketHistoryEntry,
  getTicketHistoryEntry,
  listTicketHistory,
  patchTicketHistoryEntry,
  replaceTicketHistoryEntry,
} from './ticketHistoryService'
export type { TicketHistoryCreate, TicketHistoryEntry, TicketHistoryPatch } from './ticketHistoryService'
