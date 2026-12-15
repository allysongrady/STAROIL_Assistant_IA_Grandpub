// Validation discriminée du formulaire Incidents.
//
// Chaque branche porte ses propres contraintes via `superRefine` afin que les
// erreurs soient rattachées au bon champ (`path`) et affichées sous ce champ.
import { z } from 'zod'
import {
  RECLAMATION_SUBJECT,
  RECLAMATION_SUBJECT_VALUES,
  TICKET_CATEGORIE_VALUES,
  TICKET_TYPE_INCIDENT_VALUES,
  isTicketCategorie,
} from './contract'
import { ACCEPTED_FILE_TYPES, MAX_FILE_SIZE_BYTES } from './constants'
import type { IncidentFormValues } from './types'

function isFileLike(value: unknown): value is File {
  return (
    typeof value === 'object' &&
    value !== null &&
    'name' in value &&
    'size' in value &&
    'type' in value
  )
}

/** Message destination de l'utilisateur, ou `null` si le fichier est valide. */
export function getFileValidationError(file: File | null): string | null {
  if (file === null) return null

  const extension = file.name.split('.').pop()?.toLowerCase() ?? ''
  const hasAllowedExtension = ['jpg', 'jpeg', 'png', 'webp', 'pdf'].includes(extension)
  const hasAllowedMime = (ACCEPTED_FILE_TYPES as readonly string[]).includes(file.type)

  // Certains navigateurs laissent `type` vide : l'extension fait alors foi.
  if (!hasAllowedMime && !(file.type === '' && hasAllowedExtension)) {
    return 'Format non accepté. Choisissez une image JPG, PNG, WEBP ou un fichier PDF.'
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return 'Ce fichier dépasse la taille maximale de 5 Mo. Choisissez un fichier plus petit.'
  }
  if (file.size === 0) {
    return 'Ce fichier est vide. Choisissez un justificatif lisible.'
  }
  return null
}

const pieceJointeSchema = z
  .custom<File | null>(
    (value) => value === null || value === undefined || isFileLike(value),
    { message: 'Sélectionnez un seul fichier valide.' },
  )
  .superRefine((value, context) => {
    const error = getFileValidationError(value ?? null)
    if (error) {
      context.addIssue({ code: 'custom', message: error })
    }
  })

const descriptionSchema = z
  .string()
  .trim()
  .min(10, 'Décrivez le problème en 10 caractères minimum.')

const techniqueSchema = z
  .object({
    type_incident: z.literal('INCIDENT'),
    categorie: z.string().refine(isTicketCategorie, {
      message: 'Choisissez une catégorie technique.',
    }),
    station: z.string(),
    pompe: z.string(),
    autre_categorie: z.string(),
    description: descriptionSchema,
    piece_jointe: pieceJointeSchema,
  })
  .superRefine((values, context) => {
    const needsStation =
      values.categorie === 'STATION' || values.categorie === 'POMPE'
    if (needsStation && values.station.trim() === '') {
      context.addIssue({
        code: 'custom',
        path: ['station'],
        message: 'Choisissez une station.',
      })
    }
    if (values.categorie === 'POMPE' && values.pompe.trim() === '') {
      context.addIssue({
        code: 'custom',
        path: ['pompe'],
        message: 'Choisissez une pompe.',
      })
    }
    if (values.categorie === 'AUTRE' && values.autre_categorie.trim().length < 3) {
      context.addIssue({
        code: 'custom',
        path: ['autre_categorie'],
        message: 'Précisez la catégorie en 3 caractères minimum.',
      })
    }
  })

const reclamationSchema = z.object({
  type_incident: z.literal('RECLAMATION'),
  categorie: z.string(),
  station: z.string(),
  pompe: z.string(),
  autre_categorie: z.string(),
  categorie_reclamation: z.string().refine(
    (value) => (RECLAMATION_SUBJECT_VALUES as readonly string[]).includes(value),
    { message: 'Choisissez une catégorie de réclamation.' },
  ),
  transaction_id: z.string(),
  paiement_id: z.string(),
  autre: z.string(),
  description: descriptionSchema,
  piece_jointe: pieceJointeSchema,
})
.superRefine((values, context) => {
  if (values.categorie_reclamation === RECLAMATION_SUBJECT.TRANSACTION && values.transaction_id.trim() === '') {
    context.addIssue({ code: 'custom', path: ['transaction_id'], message: 'Choisissez une transaction.' })
  }
  if (values.categorie_reclamation === RECLAMATION_SUBJECT.PAIEMENT && values.paiement_id.trim() === '') {
    context.addIssue({ code: 'custom', path: ['paiement_id'], message: 'Choisissez un paiement.' })
  }
})

const autreSchema = z.object({
  type_incident: z.literal('AUTRE'),
  categorie: z.string(),
  station: z.string(),
  pompe: z.string(),
  autre_categorie: z.string(),
  categorie_reclamation: z.string(),
  transaction_id: z.string(),
  paiement_id: z.string(),
  autre: z
    .string()
    .trim()
    .min(3, 'Indiquez le sujet de votre demande en 3 caractères minimum.'),
  description: descriptionSchema,
  piece_jointe: pieceJointeSchema,
})

export const incidentSchema = z.discriminatedUnion('type_incident', [
  techniqueSchema,
  reclamationSchema,
  autreSchema,
])

export type IncidentSchemaValues = z.infer<typeof incidentSchema>

/** Convertit les issues Zod en erreurs indexées par nom de champ. */
export function incidentIssuesToErrors(
  issues: readonly { path: PropertyKey[]; message: string }[],
): Record<string, string> {
  const errors: Record<string, string> = {}
  for (const issue of issues) {
    const field = issue.path[0]
    if (typeof field === 'string' && !errors[field]) {
      errors[field] = issue.message
    }
  }
  return errors
}

export function validateIncident(values: IncidentFormValues) {
  return incidentSchema.safeParse(values)
}

/** Valeurs backend exposées pour les tests/UI génériques. */
export const INCIDENT_TYPES = TICKET_TYPE_INCIDENT_VALUES
export const INCIDENT_CATEGORIES = TICKET_CATEGORIE_VALUES
