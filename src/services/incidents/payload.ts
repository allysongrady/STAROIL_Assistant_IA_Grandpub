import {
  RECLAMATION_SUBJECT,
  TICKET_CATEGORIE,
  TICKET_TYPE_INCIDENT,
  type TicketCategorie,
  type TicketTypeIncident,
} from './contract'
import type { IncidentFormValues } from './types'

export const FIELD_NAMES = {
  client_id: 'client_id',
  transaction_id: 'transaction_id',
  description: 'description',
  pieces_jointes: 'pieces_jointes',
  statut_ticket_id: 'statut_ticket_id',
  type_incident: 'type_incident',
  categorie: 'categorie',
  station_id: 'station_id',
  pompe_id: 'pompe_id',
  commentaire: 'commentaire',
  montant_regularise: 'montant_regularise',
} as const

/**
 * Champs acceptés par `TicketCreateRequest` (schéma OpenAPI).
 * `paiement_id` et `statut_id` n'existent pas : un paiement est rattaché via
 * `transaction_id`, et le statutVia `statut_ticket_id`.
 */
export interface TicketCreatePayload {
  client_id: string | null
  transaction_id: string | null
  description: string
  pieces_jointes: File | null
  statut_ticket_id?: string | number | null
  type_incident: TicketTypeIncident
  categorie: TicketCategorie
  station_id?: string | null
  pompe_id?: string | null
  commentaire?: string | null
  montant_regularise?: string | null
}

export interface PayloadLabels {
  autreCategorie: string
  autre: string
  reclamationTransaction: string
  reclamationPayment: string
  paymentReference: string
  transactionReference: string
}

export interface BuildPayloadOptions {
  clientId?: string | null
  /**
   * UUID de la transaction liée au paiement sélectionné.
   * Le backend ne connaît pas `paiement_id` : c'est ce UUID qui doit être
   * transmis dans `transaction_id`.
   */
  paymentTransactionId?: string | null
  paymentReference?: string | null
  transactionReference?: string | null
  labels?: Partial<PayloadLabels>
}

const DEFAULT_LABELS: PayloadLabels = {
  autreCategorie: 'Précision',
  autre: 'Sujet',
  reclamationTransaction: 'Transaction',
  reclamationPayment: 'Paiement',
  paymentReference: 'Référence du paiement',
  transactionReference: 'Référence de la transaction',
}

function subjectDetail(values: IncidentFormValues, options: BuildPayloadOptions, labels: PayloadLabels): string[] {
  const details: string[] = []

  if (
    values.type_incident === TICKET_TYPE_INCIDENT.RECLAMATION &&
    values.categorie_reclamation === RECLAMATION_SUBJECT.TRANSACTION
  ) {
    details.push(labels.reclamationTransaction)
    const reference = options.transactionReference?.trim()
    if (reference) details.push(`${labels.transactionReference} : ${reference}`)
  }

  if (
    values.type_incident === TICKET_TYPE_INCIDENT.RECLAMATION &&
    values.categorie_reclamation === RECLAMATION_SUBJECT.PAIEMENT
  ) {
    details.push(labels.reclamationPayment)
    const reference = options.paymentReference?.trim()
    if (reference) details.push(`${labels.paymentReference} : ${reference}`)
  }

  return details
}

export function buildDescription(
  values: IncidentFormValues,
  options: BuildPayloadOptions = {},
): string {
  const labels = { ...DEFAULT_LABELS, ...options.labels }
  const prefixes: string[] = []

  if (
    values.type_incident === TICKET_TYPE_INCIDENT.INCIDENT &&
    values.categorie === TICKET_CATEGORIE.AUTRE
  ) {
    prefixes.push(`${labels.autreCategorie} : ${values.autre_categorie.trim()}`)
  } else if (values.type_incident === TICKET_TYPE_INCIDENT.AUTRE) {
    prefixes.push(`${labels.autre} : ${values.autre.trim()}`)
  } else {
    prefixes.push(...subjectDetail(values, options, labels))
  }

  const body = (values.description ?? '').trim()
  const prefix = prefixes.filter(Boolean).join(' · ')
  if (prefix && body) return `${prefix}\n\n${body}`
  return prefix || body
}

export function buildPayload(
  values: IncidentFormValues,
  options: BuildPayloadOptions = {},
): TicketCreatePayload {
  const isTechnical = values.type_incident === TICKET_TYPE_INCIDENT.INCIDENT
  const isReclamation = values.type_incident === TICKET_TYPE_INCIDENT.RECLAMATION
  const paymentTransactionId = options.paymentTransactionId?.trim() || null

  const transactionId =
    isReclamation && values.categorie_reclamation === RECLAMATION_SUBJECT.TRANSACTION
      ? values.transaction_id.trim() || null
      : isReclamation && values.categorie_reclamation === RECLAMATION_SUBJECT.PAIEMENT
        ? paymentTransactionId
        : null

  return {
    client_id: options.clientId ?? null,
    transaction_id: transactionId,
    description: buildDescription(values, options),
    pieces_jointes: values.piece_jointe ?? null,
    type_incident: values.type_incident || TICKET_TYPE_INCIDENT.RECLAMATION,
    // Le backend n'accepte que STATION / POMPE / AUTRE. Une réclamation porte
    // son sujet (transaction/paiement) dans la description, pas dans ce champ.
    categorie: isTechnical
      ? values.categorie || TICKET_CATEGORIE.AUTRE
      : TICKET_CATEGORIE.AUTRE,
    station_id:
      isTechnical &&
      (values.categorie === TICKET_CATEGORIE.STATION ||
        values.categorie === TICKET_CATEGORIE.POMPE) &&
      values.station.trim() !== ''
        ? values.station.trim()
        : null,
    pompe_id:
      isTechnical &&
      values.categorie === TICKET_CATEGORIE.POMPE &&
      values.pompe.trim() !== ''
        ? values.pompe.trim()
        : null,
    commentaire: null,
    montant_regularise: null,
  }
}

export function toRequestBody(payload: TicketCreatePayload): FormData | TicketCreatePayload {
  const file = payload.pieces_jointes
  if (file instanceof File) {
    const form = new FormData()
    for (const [key, value] of Object.entries(payload)) {
      if (value === null || value === undefined) continue
      if (key === FIELD_NAMES.pieces_jointes) {
        form.append(FIELD_NAMES.pieces_jointes, file, file.name)
      } else {
        form.append(key, String(value))
      }
    }
    return form
  }
  return { ...payload }
}
