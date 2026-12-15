import { z } from 'zod'
import { isValidPhoneNumber } from 'libphonenumber-js/max'

import type { RegisterFieldName } from '../types'

// Maximum lengths aligned with the backend `User` and `Client` serializers.
export const REGISTER_LIMITS = {
  name: 150,
  company: 255,
  nif: 64,
  contactName: 128,
  phone: 20,
  email: 254,
  address: 500,
  password: 72,
} as const

// Identity of the login user, required for both account types.
const identityShape = {
  firstName: z
    .string()
    .trim()
    .min(2, 'register.errorName')
    .max(REGISTER_LIMITS.name, 'register.errorName'),
  lastName: z
    .string()
    .trim()
    .min(2, 'register.errorName')
    .max(REGISTER_LIMITS.name, 'register.errorName'),
  phone: z
    .string()
    .trim()
    .refine((value) => isValidPhoneNumber(value), 'register.errorPhone')
    .min(8, 'register.errorPhone')
    .max(REGISTER_LIMITS.phone, 'register.errorPhone'),
  email: z
    .string()
    .trim()
    .email('register.errorEmail')
    .max(REGISTER_LIMITS.email, 'register.errorEmail'),
  confirmEmail: z
    .string()
    .trim()
    .email('register.errorEmail')
    .max(REGISTER_LIMITS.email, 'register.errorEmail'),
}

// Security step fields: login password, required by the inscription endpoint.
const securityShape = {
  password: z
    .string()
    .min(8, 'register.errorPassword')
    .max(REGISTER_LIMITS.password, 'register.errorPassword'),
  confirmPassword: z
    .string()
    .min(8, 'register.errorPassword')
    .max(REGISTER_LIMITS.password, 'register.errorPassword'),
}

// Company tab fields.
const companyShape = {
  raison_sociale: z
    .string()
    .trim()
    .min(2, 'register.errorCompany')
    .max(REGISTER_LIMITS.company, 'register.errorCompany'),
  numero_nif: z.string().trim().max(REGISTER_LIMITS.nif, 'register.errorNif'),
  contact_nom: z
    .string()
    .trim()
    .min(2, 'register.errorContact')
    .max(REGISTER_LIMITS.contactName, 'register.errorContact'),
  contact_telephone: z
    .string()
    .trim()
    .refine((value) => isValidPhoneNumber(value), 'register.errorPhone')
    .max(REGISTER_LIMITS.phone, 'register.errorPhone'),
  contact_email: z
    .string()
    .trim()
    .min(1, 'register.errorContact')
    .max(REGISTER_LIMITS.email, 'register.errorContact')
    .refine((value) => z.email().safeParse(value).success, 'register.errorContact'),
  confirmContact_email: z
    .string()
    .trim()
    .min(1, 'register.errorContact')
    .max(REGISTER_LIMITS.email, 'register.errorContact')
    .refine((value) => z.email().safeParse(value).success, 'register.errorContact'),
  adresse: z.string().trim().max(REGISTER_LIMITS.address, 'register.errorAddress'),
}

// Individual tab fields.
const individualShape = {
  adresse: z.string().trim().max(REGISTER_LIMITS.address, 'register.errorAddress'),
}

// Every field rule, indexed by field name (single source of truth for the
// per-step validators built by `createStepSchema`).
const allFields = {
  ...identityShape,
  ...securityShape,
  ...companyShape,
  ...individualShape,
}

// Builds the validator of a single step by reusing the exact same field rules.
export function createStepSchema(fields: readonly RegisterFieldName[]) {
  const shape: Record<string, z.ZodType> = {}
  for (const field of fields) {
    shape[field] = allFields[field]
  }
  const schema = z.object(shape)
  if (fields.includes('email') && fields.includes('confirmEmail')) {
    return schema.refine((values) => values.email === values.confirmEmail, {
      message: 'register.errorEmailMismatch',
      path: ['confirmEmail'],
    })
  }
  if (fields.includes('contact_email') && fields.includes('confirmContact_email')) {
    return schema.refine((values) => values.contact_email === values.confirmContact_email, {
      message: 'register.errorContactEmailMismatch',
      path: ['confirmContact_email'],
    })
  }
  return schema
}

// Schema applied when the `entreprise` tab is selected.
export const registerCompanySchema = z
  .object({ ...securityShape, ...companyShape })
  .refine((values) => values.password === values.confirmPassword, {
    message: 'register.errorConfirm',
    path: ['confirmPassword'],
  })
  .refine((values) => values.contact_email === values.confirmContact_email, {
    message: 'register.errorContactEmailMismatch',
    path: ['confirmContact_email'],
  })

// Schema applied when the `particulier` tab is selected.
export const registerIndividualSchema = z
  .object({ ...identityShape, ...securityShape, ...individualShape })
  .refine((values) => values.password === values.confirmPassword, {
    message: 'register.errorConfirm',
    path: ['confirmPassword'],
  })
  .refine((values) => values.email === values.confirmEmail, {
    message: 'register.errorEmailMismatch',
    path: ['confirmEmail'],
  })
