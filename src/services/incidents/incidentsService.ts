import { ApiError, ApiNetworkError, apiClient } from '@/lib'
import { PENDING_STATUT_CODE } from './contract'
import { toRequestBody, type TicketCreatePayload } from './payload'
import type { Incident } from './types'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function firstString(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim()
    if (typeof value === 'number') return String(value)
  }
  return ''
}

const TICKETS_URL = '/supervision/tickets/'

async function getPendingStatutTicketId(): Promise<string | number> {
  const { data } = await apiClient.get<unknown>('/core/statuts-ticket/', {
    params: { page_size: 100 },
  })
  const statuses = Array.isArray(data)
    ? data
    : isRecord(data) && Array.isArray(data.results)
      ? data.results
      : []
  const normalizeCode = (value: string) =>
    value.normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .replace(/[\s_-]+/g, '')
  const expectedCode = normalizeCode(PENDING_STATUT_CODE)
  const pending = statuses.find((item) => {
    if (!isRecord(item)) return false
    return normalizeCode(String(item.code ?? item.libelle ?? item.nom ?? '')) === expectedCode
  })
  if (!isRecord(pending) || (typeof pending.id !== 'number' && typeof pending.id !== 'string')) {
    throw new Error(`Le statut ${PENDING_STATUT_CODE} est introuvable dans le référentiel des tickets.`)
  }
  return pending.id
}

function toIncident(raw: unknown): Incident {
  const record = isRecord(raw) ? raw : {}
  return {
    id: firstString(record.id),
    reference: firstString(record.reference, record.ref, record.numero),
    status: firstString(record.statut_ticket_display, record.status_display, record.statut_display, record.statut, record.status, record.etat),
    date: firstString(record.date_ouverture, record.created_at, record.date_creation, record.date),
  }
}

export async function createIncident(payload: TicketCreatePayload): Promise<Incident> {
  const statutTicketId = await getPendingStatutTicketId()
  const body = toRequestBody({ ...payload, statut_ticket_id: statutTicketId })
  const { data } = await apiClient.post<unknown>(TICKETS_URL, body)
  return toIncident(data)
}

/** Message convivial, sans détails techniques ni code HTTP. */
export function getIncidentsErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 400) {
      const detail = error.message.trim()
      const usefulDetail = detail && detail !== 'Erreur 400.' ? detail.slice(0, 200) : ''
      return usefulDetail
        ? `Certaines informations sont invalides : ${usefulDetail}`
        : 'Certaines informations sont invalides. Vérifiez les champs signalés puis réessayez.'
    }
    if (error.status === 401) {
      return 'Votre session a expiré. Reconnectez-vous puis réessayez.'
    }
    if (error.status === 404) {
      return 'Le service des incidents est indisponible pour le moment. Réessayez plus tard.'
    }
    if (error.status >= 500) {
      return 'Le serveur rencontre un problème. Votre saisie est conservée : réessayez dans un instant.'
    }
  }
  if (error instanceof ApiNetworkError) {
    return error.failure === 'offline'
      ? 'Impossible de joindre le service des incidents. Vérifiez votre connexion puis réessayez.'
      : 'Le service des incidents met trop de temps à répondre. Votre saisie est conservée : réessayez dans un instant.'
  }
  return "L'envoi de votre incident a échoué. Votre saisie est conservée : réessayez."
}
