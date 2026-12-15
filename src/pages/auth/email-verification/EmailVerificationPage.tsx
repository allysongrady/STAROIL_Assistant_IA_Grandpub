// Email verification page: 4-digit OTP confirming the signup e-mail address.
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { LoaderCircle, MailCheck, RefreshCw } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useToast } from '@/components/ui/toast'
import { ApiError, ApiNetworkError } from '@/lib'
import { ROUTE_PATHS } from '@/routes/routes'
import { verifyClientEmail, resendOtp } from '@/pages/auth/register/services'
import { AuthCard } from '@/pages/auth/components'

interface VerificationLocationState {
  email?: string
  message?: string
}

const CODE_LENGTH = 4
const RESEND_SECONDS = 30
const EMAIL_STORAGE_KEY = 'emailVerificationEmail'
const MESSAGE_STORAGE_KEY = 'emailVerificationMessage'

export function EmailVerificationPage() {
  const { t } = useTranslation()
  const { toast, error: showError } = useToast()
  const location = useLocation()
  const navigate = useNavigate()
  const locationState = location.state as VerificationLocationState | null
  const email =
    locationState?.email?.trim() || sessionStorage.getItem(EMAIL_STORAGE_KEY)?.trim() ||
    ''
  const [message, setMessage] = useState(
    locationState?.message?.trim() || sessionStorage.getItem(MESSAGE_STORAGE_KEY)?.trim() || '',
  )
  const [code, setCode] = useState('')
  const [countdown, setCountdown] = useState(RESEND_SECONDS)
  const [submitting, setSubmitting] = useState(false)
  const [resending, setResending] = useState(false)
  const [error, setError] = useState('')
  const inputsRef = useRef<Array<HTMLInputElement | null>>([])

  useEffect(() => {
    if (countdown <= 0) return
    const id = window.setInterval(() => {
      setCountdown((c) => (c > 0 ? c - 1 : 0))
    }, 1000)
    return () => window.clearInterval(id)
  }, [countdown])

  const handleResend = async () => {
    if (!email) return
    setResending(true)
    try {
      const response = await resendOtp({ email })
      setMessage(response.message)
      sessionStorage.setItem(EMAIL_STORAGE_KEY, response.client_email)
      sessionStorage.setItem(MESSAGE_STORAGE_KEY, response.message)
      setCode('')
      setCountdown(RESEND_SECONDS)
      inputsRef.current[0]?.focus()
      toast.success(t('register.verifyResendSent', { defaultValue: 'Un nouveau code a été envoyé.' }))
    } catch (caught) {
      showError(
        t('register.verifyResendError', { defaultValue: 'Impossible de renvoyer le code.' }),
        caught instanceof ApiError ? caught.message : undefined,
      )
    } finally {
      setResending(false)
    }
  }

  const handleChange = (index: number, value: string) => {
    const digit = value.replace(/\D/g, '').slice(0, 1)
    const next = code.split('')
    next[index] = digit
    setCode(next.join(''))
    if (digit && index < CODE_LENGTH - 1) {
      inputsRef.current[index + 1]?.focus()
    }
  }

  const handleKeyDown = (index: number, event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace' && !code[index] && index > 0) {
      event.preventDefault()
      inputsRef.current[index - 1]?.focus()
    }
    if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault()
      inputsRef.current[index - 1]?.focus()
    }
    if (event.key === 'ArrowRight' && index < CODE_LENGTH - 1) {
      event.preventDefault()
      inputsRef.current[index + 1]?.focus()
    }
  }

  const handlePaste = (event: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, CODE_LENGTH)
    if (!pasted) return
    event.preventDefault()
    setCode(pasted)
    inputsRef.current[Math.min(pasted.length, CODE_LENGTH - 1)]?.focus()
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (code.length !== CODE_LENGTH || submitting) return

    setSubmitting(true)
    setError('')
    try {
      await verifyClientEmail(email, code)
      sessionStorage.removeItem(EMAIL_STORAGE_KEY)
      sessionStorage.removeItem(MESSAGE_STORAGE_KEY)
      toast.success(t('register.verifySuccess'))
      navigate(ROUTE_PATHS.home, {
        replace: true,
        state: { registerEmailVerified: true },
      })
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 400) {
        setError(t('register.verifyInvalid'))
      } else if (caught instanceof ApiNetworkError) {
        setError(t('register.verifyNetworkError'))
      } else {
        setError(t('register.verifyError'))
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (!email) {
    return <Navigate to={ROUTE_PATHS.auth.register} replace />
  }

  return (
    <AuthCard
      className="max-w-md"
      icon={MailCheck}
      title={t('register.verifyTitle')}
      description={message || t('register.verifySentTo', { email })}
      footer={
        <div className="text-center space-y-2">
          {countdown > 0 ? (
            <p className="text-muted-foreground text-sm">
              {t('register.verifyResendIn', { seconds: countdown })}
            </p>
          ) : (
            <>
              <p className="text-muted-foreground text-sm">
                {t('register.verifyNoCode')}
              </p>
              <button
                type="button"
                className="flex items-center justify-center gap-1 px-3 py-2 rounded-lg border border-brand/40 text-brand font-medium hover:bg-brand/10 transition-colors disabled:pointer-events-none disabled:opacity-50"
                onClick={handleResend}
                disabled={submitting || resending}
              >
                {resending ? (
                  <>
                    <LoaderCircle className="size-3 animate-spin" aria-hidden="true" />
                    {t('register.verifyResending', { defaultValue: 'Envoi...' })}
                  </>
                ) : (
                  <>
                    <RefreshCw className="size-4" aria-hidden="true" />
                    {t('register.verifyResend')}
                  </>
                )}
              </button>
            </>
          )}
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="grid gap-4" aria-busy={submitting}>
        <div className="flex justify-center gap-2">
          {Array.from({ length: CODE_LENGTH }).map((_, index) => (
            <Input
              key={index}
              ref={(el) => {
                inputsRef.current[index] = el
              }}
              autoFocus={index === 0}
              autoComplete="one-time-code"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={1}
              value={code[index] ?? ''}
              aria-label={`${t('register.verifyCode')} ${index + 1}`}
              disabled={submitting}
              className="h-12 w-10 px-0 text-center text-lg font-semibold"
              onChange={(e) => handleChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              onPaste={handlePaste}
              onFocus={(e) => e.target.select()}
            />
          ))}
        </div>

        {error && (
          <p id="email-verification-error" role="alert" className="text-destructive text-sm text-center">
            {error}
          </p>
        )}

        <Button
          type="submit"
          size="lg"
          className="h-11 w-full"
          disabled={code.length !== CODE_LENGTH || submitting}
          aria-busy={submitting}
        >
          {submitting && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
          {t('register.verifyButton')}
        </Button>
      </form>
    </AuthCard>
  )
}
