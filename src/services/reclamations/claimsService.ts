// Réclamations du client connecté.
//
// Endpoints :
//   GET /clients/reclamations/   liste des réclamations du client
//
// `apiClient` préfixe déjà avec /api/v1 (voir config/env), d'où le chemin
// relatif ci-dessous.
import { ApiError, ApiNetworkError, apiClient } from '@/lib'
import { RECLAMATIONS_PATH } from './reclamationsConfig'

export interface CustomerClaim {
  id: string
  reference: string
  object: string
  description?: string | null
  type?: string | null
  transactionId?: string | null
  categoryId?: number | null
  status: string
  statusLabel?: string | null
  date: string
}

export interface CustomerClaimCreate {
  description: string
  client_id: string
  transaction_id?: string | null
  pieces_jointes?: File[]
}

export type CustomerClaimPatch = Partial<CustomerClaimCreate>

// Forme brute renvoyée par le backend (DRF) — tolérante : les noms exacts
// sont normalisés dans `toCustomerClaim`.
interface RawClaim {
  id: string | number
  reference?: string | null
  ref?: string | null
  numero?: string | null
  object?: string | null
  objet?: string | null
  titre?: string | null
  title?: string | null
  description?: string | null
  details?: string | null
  type?: string | null
  type_reclamation?: string | null
  type_ticket_code?: string | null
  categorie?: string | null
  categorie_ticket_id?: number | null
  transaction_id?: string | number | null
  status?: string | null
  statut?: string | null
  etat?: string | null
  statut_ticket_code?: string | null
  statut_ticket_display?: string | null
  status_display?: string | null
  statut_display?: string | null
  date?: string | null
  created_at?: string | null
  date_creation?: string | null
  date_ouverture?: string | null
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isRawClaim(value: unknown): value is RawClaim {
  return (
    isRecord(value) &&
    (typeof value.id === 'string' || typeof value.id === 'number')
  )
}

function toFormDescription(value: string | null): string | null {
  if (!value) return value
  return value.replace(/^[^:\n]{1,60} : [^\n]{1,200}\n\n/, '')
}

function toCustomerClaim(raw: RawClaim): CustomerClaim {
  return {
    id: String(raw.id),
    reference: raw.reference ?? raw.ref ?? raw.numero ?? String(raw.id),
    object: raw.object ?? raw.objet ?? raw.titre ?? raw.title ?? '',
    description: toFormDescription(raw.description ?? raw.details ?? null),
    type: raw.type_ticket_code ?? raw.type ?? raw.type_reclamation ?? raw.categorie ?? null,
    transactionId: raw.transaction_id == null ? null : String(raw.transaction_id),
    categoryId: raw.categorie_ticket_id ?? null,
    status: raw.statut_ticket_code ?? raw.status ?? raw.statut ?? raw.etat ?? '',
    statusLabel: raw.statut_ticket_display ?? raw.status_display ?? raw.statut_display ?? null,
    date:
      raw.date_ouverture ??
      raw.date ??
      raw.created_at ??
      raw.date_creation ??
      new Date().toISOString(),
  }
}

type RawClaimList =
  | RawClaim[]
  | {
      count?: number
      next?: string | null
      previous?: string | null
      results?: unknown
    }

function unwrapList(data: RawClaimList): RawClaim[] {
  const value = Array.isArray(data) ? data : data.results
  return Array.isArray(value) ? value.filter(isRawClaim) : []
}

export async function listCustomerClaims(clientId?: string): Promise<CustomerClaim[]> {
  const { data } = await apiClient.get<RawClaimList>(RECLAMATIONS_PATH, {
    params: { no_pagination: true, ...(clientId ? { client: clientId } : {}) },
  })
  return unwrapList(data).map(toCustomerClaim)
}

export async function getCustomerClaim(id: string): Promise<CustomerClaim> {
  const { data } = await apiClient.get<RawClaim>(`${RECLAMATIONS_PATH}${encodeURIComponent(id)}/`)
  return toCustomerClaim(data)
}

export async function createCustomerClaim(payload: CustomerClaimCreate): Promise<CustomerClaim> {
  const { pieces_jointes: attachments, ...fields } = payload
  let body: FormData | typeof fields = fields
  if (attachments?.length) {
    const formData = new FormData()
    formData.append('description', fields.description)
    formData.append('client_id', fields.client_id)
    if (fields.transaction_id) formData.append('transaction_id', fields.transaction_id)
    attachments.forEach((file) => formData.append('pieces_jointes', file))
    body = formData
  }
  const { data } = await apiClient.post<RawClaim>(RECLAMATIONS_PATH, body)
  return toCustomerClaim(data)
}

export async function replaceCustomerClaim(
  id: string,
  payload: CustomerClaimCreate,
): Promise<CustomerClaim> {
  const { data } = await apiClient.put<RawClaim>(
    `${RECLAMATIONS_PATH}${encodeURIComponent(id)}/`,
    payload,
  )
  return toCustomerClaim(data)
}

export async function patchCustomerClaim(
  id: string,
  payload: CustomerClaimPatch,
): Promise<CustomerClaim> {
  const { data } = await apiClient.patch<RawClaim>(
    `${RECLAMATIONS_PATH}${encodeURIComponent(id)}/`,
    payload,
  )
  return toCustomerClaim(data)
}

export async function deleteCustomerClaim(id: string): Promise<void> {
  await apiClient.delete(`${RECLAMATIONS_PATH}${encodeURIComponent(id)}/`)
}

export function getReclamationsErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 400) {
      const detail = error.message === 'Erreur 400.' ? '' : ` ${error.message}`
      return `Les informations envoyées sont invalides.${detail}`
    }
    if (error.status === 401) {
      return 'Votre session a expiré. Reconnectez-vous puis réessayez.'
    }
    if (error.status === 404) {
      return 'Le service des réclamations est introuvable. Vérifiez votre connexion ou réessayez plus tard.'
    }
    if (error.status >= 500) {
      return 'Le serveur rencontre un problème. Veuillez réessayer plus tard.'
    }
  }

  if (error instanceof ApiNetworkError) {
    return 'Impossible de joindre le service des réclamations. Vérifiez votre connexion internet.'
  }

  return 'Une erreur est survenue lors du chargement ou de l’envoi de votre réclamation. Veuillez réessayer.'
}
