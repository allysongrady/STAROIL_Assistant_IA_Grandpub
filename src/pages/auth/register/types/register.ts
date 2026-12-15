// Types for the registration form (one account type per tab).

// Account type chosen on the registration page.
export type AccountType = 'particulier' | 'entreprise'

// Individual account identity fields. For companies, the account identity is
// collected from the required company contact fields instead.
export interface IdentityFormValues {
  firstName: string
  lastName: string
  phone: string
  email: string
  confirmEmail: string
}

// Company account and company contact fields.
export interface CompanyFormValues {
  raison_sociale: string
  numero_nif: string
  contact_nom: string
  contact_telephone: string
  contact_email: string
  confirmContact_email: string
  adresse: string
}

// Individual tab fields.
export interface IndividualFormValues {
  adresse: string
}

// Security step fields: login password, required by `/clients/auth/inscription/`.
export interface PasswordFormValues {
  password: string
  confirmPassword: string
}

// Full controlled state of the registration form.
// The password is collected on a dedicated security step: the inscription
// endpoint rejects the request (400) without it.
export interface RegisterFormValues
  extends IdentityFormValues,
    CompanyFormValues,
    IndividualFormValues,
    PasswordFormValues {}

// Name of a form field, used by the shared change handler.
export type RegisterFieldName = keyof RegisterFormValues

// Change handler passed to every field component.
export type RegisterFieldChange = (name: RegisterFieldName, value: string) => void
