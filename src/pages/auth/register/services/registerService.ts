import { apiClient } from '@/lib'

import type { AccountType, RegisterFieldName, RegisterFormValues } from '../types'

const INSCRIPTION_ENDPOINT = '/clients/auth/inscription/'
const REGISTER_REQUEST_TIMEOUT_MS = 60_000

// `type_compte` values expected by `POST /clients/auth/inscription/`
// (uppercase enum, unlike the frontend `AccountType`).
const TYPE_COMPTE: Record<AccountType, 'ENTREPRISE' | 'PARTICULIER'> = {
  entreprise: 'ENTREPRISE',
  particulier: 'PARTICULIER',
}

// Exact request body of `POST /clients/auth/inscription/`. Only documented
// fields are sent: the endpoint rejects neither more nor less, and several
// optional fields fail validation when sent as empty strings.
export interface InscriptionClientRequest {
  type_compte: 'ENTREPRISE' | 'PARTICULIER'
  prenom: string
  nom: string
  telephone: string
  email: string
  password: string
  raison_sociale?: string
}

// `202` response of the inscription endpoint: the account is pending OTP
// verification, so no client or user identifier exists yet.
export interface InscriptionClientResponse {
  client_email: string
  message: string
}

// Builds the exact `InscriptionClientRequest` body. `raison_sociale` is only
// sent for companies: for individuals the backend defaults it from
// first/last name, and a blank value would fail validation.
function buildPayload(
  values: RegisterFormValues,
  type: AccountType,
): InscriptionClientRequest {
  const companyContactNames = values.contact_nom.trim().split(/\s+/).filter(Boolean)
  // Un seul mot de contact : on le réutilise pour prénom et nom afin d'éviter
  // un `nom` vide que le backend rejette ("Ce champ ne peut être vide").
  const prenom = companyContactNames[0] ?? ''
  const nom = companyContactNames.length > 1
    ? companyContactNames.slice(1).join(' ')
    : prenom
  const payload: InscriptionClientRequest = {
    type_compte: TYPE_COMPTE[type],
    prenom: type === 'entreprise' ? prenom : values.firstName.trim(),
    nom: type === 'entreprise' ? nom : values.lastName.trim(),
    telephone: type === 'entreprise' ? values.contact_telephone.trim() : values.phone.trim(),
    email: type === 'entreprise' ? values.contact_email.trim() : values.email.trim(),
    password: values.password,
  }

  if (type === 'entreprise') {
    payload.raison_sociale = values.raison_sociale.trim()
  }

  return payload
}

// `POST /clients/auth/inscription/` creates the signup request and the user
// account (inactive until back-office validation) and sends the email OTP.
export async function registerClient(
  values: RegisterFormValues,
  type: AccountType,
): Promise<InscriptionClientResponse> {
  const payload = buildPayload(values, type)

  const { data } = await apiClient.post<InscriptionClientResponse>(
    INSCRIPTION_ENDPOINT,
    payload,
    {
      auth: false,
      timeoutMs: REGISTER_REQUEST_TIMEOUT_MS,
    },
  )
  return data
}

export interface VerifyClientEmailResponse {
  id: string
  user_id: string
}

export async function verifyClientEmail(
  email: string,
  codeOtp: string,
): Promise<VerifyClientEmailResponse> {
  const { data } = await apiClient.post<VerifyClientEmailResponse>(
    '/authentication/verifier-email/',
    { client_email: email.trim().toLowerCase(), code_otp: codeOtp.trim() },
    { auth: false },
  )
  return data
}

// Renvoie un code OTP de vérification par email (inscription, particulier ou entreprise).
// Endpoint : POST /api/v1/authentication/envoyer-otp/
export async function resendOtp(payload: {
  email: string
  raison_sociale?: string
}): Promise<Pick<InscriptionClientResponse, 'client_email' | 'message'>> {
  const { data } = await apiClient.post<Pick<InscriptionClientResponse, 'client_email' | 'message'>>(
    '/authentication/envoyer-otp/',
    { ...payload, email: payload.email.trim().toLowerCase() },
    { auth: false },
  )
  return data
}

// Turns an error payload into field errors plus an optional global message.
// Handles both DRF field errors (`{ field: ["message"] }`) and the generic
// shape (`{ error, detail }`) returned for e.g. duplicate e-mail.
export interface RegisterSubmitErrors {
  fieldErrors: Record<string, string | undefined>
  globalError: string | null
}

// Backend field names → form field names: the inscription endpoint speaks
// `prenom`/`nom`/`telephone`, the form speaks `firstName`/`lastName`/`phone`.
const BACKEND_FIELD_MAP: Record<string, RegisterFieldName> = {
  prenom: 'firstName',
  nom: 'lastName',
  telephone: 'phone',
  email: 'email',
  // nif: 'nif',
  password: 'password',
  raison_sociale: 'raison_sociale',
}

export function extractFieldErrors(
  payload: unknown,
  fields: readonly RegisterFieldName[],
): RegisterSubmitErrors {
  const fieldErrors: Record<string, string | undefined> = {}
  const global: string[] = []

  if (payload !== null && typeof payload === 'object' && !Array.isArray(payload)) {
    const record = payload as Record<string, unknown>

    const detail = record.detail
    if (typeof detail === 'string' && detail.trim() !== '') {
      global.push(detail)
    } else {
      const error = record.error
      if (typeof error === 'string' && error.trim() !== '') global.push(error)
    }

    for (const [field, value] of Object.entries(record)) {
      if (field === 'error' || field === 'detail') continue
      const message = Array.isArray(value) ? value[0] : value
      if (typeof message !== 'string' || message === '') continue
      const isCompanyForm = fields.includes('contact_nom')
      const companyFieldMap: Record<string, RegisterFieldName> = {
        prenom: 'contact_nom',
        nom: 'contact_nom',
        telephone: 'contact_telephone',
        email: 'contact_email',
      }
      const mapped = (isCompanyForm ? companyFieldMap[field] : undefined) ?? BACKEND_FIELD_MAP[field] ?? field
      if (fields.includes(mapped as RegisterFieldName)) {
        fieldErrors[mapped] = message
      } else {
        global.push(message)
      }
    }
  }

  return { fieldErrors, globalError: global.length > 0 ? global.join(' ') : null }
}
