import { z } from 'zod'

// Zod schemas for the auth forms. Replace with real validation rules.
export const loginSchema = z.object({
  email: z.string().min(1).email(),
  password: z.string().min(1),
  rememberMe: z.boolean().optional(),
})

export const forgotPasswordSchema = z.object({
  email: z.string().min(1).email(),
})

export const verifyOtpSchema = z.object({
  otp: z.string().regex(/^\d{6}$/, 'auth.invalidOtp'),
})

export const resetPasswordSchema = z
  .object({
    password: z.string().min(1),
    confirmPassword: z.string().min(1),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: 'auth.passwordMismatch',
    path: ['confirmPassword'],
  })
