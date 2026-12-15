import type { AccountType, RegisterFieldName } from '../types'

// One step of the multi-step form.
export interface RegisterStep {
  id: 'identity' | 'company' | 'details' | 'address' | 'security' | 'validation'
  labelKey: string
  fields: RegisterFieldName[]
}

const IDENTITY_FIELDS: RegisterFieldName[] = [
  'firstName',
  'lastName',
  'phone',
  'email',
  'confirmEmail',
]

const COMPANY_FIELDS: RegisterFieldName[] = [
  'raison_sociale',
  'numero_nif',
  'contact_nom',
  'contact_telephone',
  'contact_email',
  'confirmContact_email',
]

const INDIVIDUAL_FIELDS: RegisterFieldName[] = ['adresse']
const ADDRESS_FIELDS: RegisterFieldName[] = ['adresse']

// The merged security+validation step carries the password fields plus the CGU
// checkbox (enforced natively by the browser, no Zod rule needed).
const SECURITY_VALIDATION_FIELDS: RegisterFieldName[] = ['password', 'confirmPassword']

// Field groups per step, per account type. The final submission still validates
// `registerCompanySchema` / `registerIndividualSchema` in full.
export const REGISTER_STEPS: Record<AccountType, RegisterStep[]> = {
  particulier: [
    { id: 'identity', labelKey: 'register.steps.personal', fields: IDENTITY_FIELDS },
    { id: 'details', labelKey: 'register.steps.details', fields: INDIVIDUAL_FIELDS },
    { id: 'security', labelKey: 'register.steps.security', fields: SECURITY_VALIDATION_FIELDS },
  ],
  entreprise: [
    { id: 'company', labelKey: 'register.steps.account', fields: COMPANY_FIELDS },
    { id: 'address', labelKey: 'register.steps.address', fields: ADDRESS_FIELDS },
    { id: 'security', labelKey: 'register.steps.security', fields: SECURITY_VALIDATION_FIELDS },
  ],
}
