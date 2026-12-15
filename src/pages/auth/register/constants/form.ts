import type { AccountType, RegisterFormValues } from '../types'

// Account types rendered as tabs on the registration page.
export const ACCOUNT_TYPES = ['particulier', 'entreprise'] as const satisfies readonly AccountType[]

// Initial state of the controlled registration form.
export const EMPTY_REGISTER_FORM: RegisterFormValues = {
  firstName: '',
  lastName: '',
  phone: '',
  email: '',
  confirmEmail: '',
  password: '',
  confirmPassword: '',
  raison_sociale: '',
  numero_nif: '',
  contact_nom: '',
  contact_telephone: '',
  contact_email: '',
  confirmContact_email: '',
  adresse: '',
}
