// Contrat d'écriture de `POST /api/v1/supervision/tickets/`.
//
// Ces valeurs ne sont pas des choix UI : elles reproduisent exactement les
// énumérations `TypeIncidentEnum` et `CategorieEnum` du schéma OpenAPI du
// backend. Le formulaire doit utiliser ces constantes (et uniquement elles)
// pour tout ce qui est envoyé au serveur.
//
// Source : GET /api/v1/schema/?format=json → components.schemas

export const TICKET_TYPE_INCIDENT = {
  INCIDENT: 'INCIDENT',
  RECLAMATION: 'RECLAMATION',
  AUTRE: 'AUTRE',
} as const

export type TicketTypeIncident =
  (typeof TICKET_TYPE_INCIDENT)[keyof typeof TICKET_TYPE_INCIDENT]

export const TICKET_TYPE_INCIDENT_VALUES = Object.values(TICKET_TYPE_INCIDENT) as readonly TicketTypeIncident[]

/** Catégories acceptées par le champ `categorie` de la création de ticket. */
export const TICKET_CATEGORIE = {
  STATION: 'STATION',
  POMPE: 'POMPE',
  TRANSACTION: 'TRANSACTION',
  PAIEMENT: 'PAIEMENT',
  AUTRE: 'AUTRE',
} as const

export type TicketCategorie = (typeof TICKET_CATEGORIE)[keyof typeof TICKET_CATEGORIE]

export const TICKET_CATEGORIE_VALUES = Object.values(TICKET_CATEGORIE) as readonly TicketCategorie[]

export function isTicketCategorie(value: unknown): value is TicketCategorie {
  return (
    typeof value === 'string' &&
    (TICKET_CATEGORIE_VALUES as readonly string[]).includes(value)
  )
}

/**
 * Sujets proposés au client pour une réclamation.
 *
 * Ce ne sont PAS des valeurs envoyées dans `categorie` : le backend n'accepte
 * que STATION / POMPE / AUTRE. Le sujet est conservé dans la description et
 * l'éventuel identifiant transaction/paiement est transmis via `transaction_id`.
 */
export const RECLAMATION_SUBJECT = {
  TRANSACTION: 'TRANSACTION',
  PAIEMENT: 'PAIEMENT',
  AUTRE: 'AUTRE',
} as const

export type ReclamationSubject = (typeof RECLAMATION_SUBJECT)[keyof typeof RECLAMATION_SUBJECT]

export const RECLAMATION_SUBJECT_VALUES = Object.values(RECLAMATION_SUBJECT) as readonly ReclamationSubject[]

/** Code du statut initial, résolu dynamiquement dans `/core/statuts-ticket/`. */
export const PENDING_STATUT_CODE = 'EN_ATTENTE'
