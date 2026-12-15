// Barrel du module Incidents.
export {
  PENDING_STATUT_CODE,
  RECLAMATION_SUBJECT,
  RECLAMATION_SUBJECT_VALUES,
  TICKET_CATEGORIE,
  TICKET_CATEGORIE_VALUES,
  TICKET_TYPE_INCIDENT,
  TICKET_TYPE_INCIDENT_VALUES,
  isTicketCategorie,
} from './contract'
export type {
  ReclamationSubject,
  TicketCategorie,
  TicketTypeIncident,
} from './contract'
export { ACCEPTED_FILE_EXTENSIONS, ACCEPTED_FILE_TYPES, FILE_HINT, MAX_FILE_SIZE_BYTES, formatFileSize } from './constants'
export { createIncident, getIncidentsErrorMessage } from './incidentsService'
export { FIELD_NAMES, buildPayload, buildDescription, toRequestBody } from './payload'
export type { BuildPayloadOptions, PayloadLabels, TicketCreatePayload } from './payload'
export { listPompesByStation } from './pompesService'
export {
  INCIDENT_CATEGORIES,
  INCIDENT_TYPES,
  getFileValidationError,
  incidentIssuesToErrors,
  incidentSchema,
  validateIncident,
} from './schema'
export type {
  CategorieReclamation,
  CategorieTechnique,
  Incident,
  IncidentFormValues,
  PompeOption,
  TypeIncident,
} from './types'
