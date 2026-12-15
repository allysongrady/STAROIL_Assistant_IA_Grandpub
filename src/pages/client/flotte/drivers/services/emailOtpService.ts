// Email OTP verification used before creating a conducteur (Option B).
//
//  1. `POST /authentication/envoyer-otp/` sends a 6-digit code to the address.
//  2. `POST /authentication/verifier-email/` checks the code and confirms the
//     address. It creates no entity: the conducteur is created afterwards by
//     the regular `/clients/conducteurs/` endpoint.
//
// Both endpoints are public (`security: {}`), hence `auth: false`.
import { apiClient } from '@/lib'

const SEND_OTP_ENDPOINT = '/authentication/envoyer-otp/'
const VERIFY_EMAIL_ENDPOINT = '/authentication/verifier-email/'

export interface SendEmailOtpResponse {
  client_email: string
  message: string
}

export interface VerifyEmailOtpResponse {
  client_email: string
  email_verifie: boolean
  message: string
}

export async function sendEmailOtp(
  email: string,
  raisonSociale: string,
): Promise<SendEmailOtpResponse> {
  const { data } = await apiClient.post<SendEmailOtpResponse>(
    SEND_OTP_ENDPOINT,
    {
      email: email.trim().toLowerCase(),
      raison_sociale: raisonSociale.trim(),
    },
    { auth: false },
  )
  return data
}

export async function verifyEmailOtp(
  email: string,
  codeOtp: string,
): Promise<VerifyEmailOtpResponse> {
  const { data } = await apiClient.post<VerifyEmailOtpResponse>(
    VERIFY_EMAIL_ENDPOINT,
    {
      client_email: email.trim().toLowerCase(),
      code_otp: codeOtp.trim(),
    },
    { auth: false },
  )
  return data
}
