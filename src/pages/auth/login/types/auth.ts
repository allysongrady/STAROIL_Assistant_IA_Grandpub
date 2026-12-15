import { z } from 'zod'
import type { AccountType, User } from '@/types'
import {
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  verifyOtpSchema,
} from '../constants/validation'

// Authenticated user shape (extends the base RBAC user).
//
// `type` is resolved from the backend at login
// (`/users/me/?expand=client` → `client.type_client`). It stays nullable for
// accounts without a linked client (e.g. back-office users): an unresolved
// value must NOT be coerced into a client space (see `resolveClientSpace`).
export interface AuthUser extends Omit<User, 'type'> {
  type: AccountType | null
  /** Raw `TypeClient` id from the backend (null when unknown). */
  typeClient: number | null
  firstName: string
  lastName: string
  roles: string[]
  /** Django group display names (from `/users/me/`), e.g. functional roles. */
  groups: string[]
  /**
   * Django group ids (from `/users/me/` `groups`). The stable identifier of
   * the functional role — display names can be renamed in the back office.
   */
  groupIds: number[]
  isActive: boolean
  createdAt: string
}

// Access and refresh token pair.
export interface AuthTokens {
  accessToken: string
  refreshToken?: string
  expiresIn?: number
}

// Lifecycle status of the authentication flow.
export type AuthStatus = 'idle' | 'loading' | 'authenticated' | 'unauthenticated'

// Payload used by the login endpoint.
export interface LoginPayload {
  email: string
  password: string
  rememberMe?: boolean
}

// Response returned by the login endpoint.
export interface LoginResponse {
  user: AuthUser
  tokens: AuthTokens
}

// Response returned by the forgot-password endpoint (request-OTP flow).
export interface ForgotPasswordResponse {
  otp: string
  email: string
}

// Response returned when the OTP is accepted.
export interface VerifyOtpResponse {
  resetToken: string
}

// Values of the login form (validated by the login schema).
export type LoginFormValues = z.infer<typeof loginSchema>

// Values of the forgot-password form.
export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>

// Values of the OTP verification form.
export type VerifyOtpFormValues = z.infer<typeof verifyOtpSchema>

// Values of the reset-password form.
export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>
