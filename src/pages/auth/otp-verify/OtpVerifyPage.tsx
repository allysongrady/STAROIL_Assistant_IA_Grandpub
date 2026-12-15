// OTP verification page: 6-digit code with resend countdown.
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { LoaderCircle, ShieldCheck } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useToast } from '@/components/ui/toast'
import { ApiError } from '@/lib'
import { forgotPassword, verifyOtp } from '@/pages/auth/login/services'
import { ROUTE_PATHS } from '@/routes/routes'
import { AuthCard } from '@/pages/auth/components'

const RESEND_SECONDS = 30
const CODE_LENGTH = 6
const MAX_ATTEMPTS = 3

interface OtpLocationState {
  email?: string
}

export function OtpVerifyPage() {
  const { t } = useTranslation()
  const { toast, error } = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const email = (location.state as OtpLocationState | null)?.email ?? ''
  const [code, setCode] = useState('')
  const [countdown, setCountdown] = useState(RESEND_SECONDS)
  const [attempts, setAttempts] = useState(0)
  const [verifying, setVerifying] = useState(false)
  const [resending, setResending] = useState(false)
  const [blocked, setBlocked] = useState(false)
  const inputsRef = useRef<Array<HTMLInputElement | null>>([])

  useEffect(() => {
    if (countdown <= 0) return
    const id = window.setInterval(() => {
      setCountdown((c) => (c > 0 ? c - 1 : 0))
    }, 1000)
    return () => window.clearInterval(id)
  }, [countdown])

  const handleResend = async () => {
    if (!email || resending) return
    setResending(true)
    try {
      await forgotPassword(email)
      setAttempts(0)
      setBlocked(false)
      setCode('')
      setCountdown(RESEND_SECONDS)
      inputsRef.current[0]?.focus()
      toast.success(t('auth.otpSent'))
    } catch (caught) {
      error(
        t('auth.forgotError'),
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

  const handleVerify = async () => {
    if (code.length !== CODE_LENGTH || blocked || verifying) return
    setVerifying(true)
    try {
      await verifyOtp(email, code)
      toast.success(t('auth.otpSuccess'))
      navigate(ROUTE_PATHS.auth.resetPassword, {
        state: { email, otp: code },
        replace: true,
      })
    } catch (caught) {
      const next = attempts + 1
      setAttempts(next)
      setCode('')
      inputsRef.current[0]?.focus()

      if (next >= MAX_ATTEMPTS) {
        setBlocked(true)
        error(t('auth.otpBlocked'))
      } else if (caught instanceof ApiError && caught.status !== 400) {
        error(t('auth.verifyError'), caught.message)
      } else {
        error(t('auth.otpInvalid'), t('auth.otpAttemptsLeft', { count: MAX_ATTEMPTS - next }))
      }
    } finally {
      setVerifying(false)
    }
  }

  if (!email) {
    return <Navigate to={ROUTE_PATHS.auth.forgotPassword} replace />
  }

  return (
    <AuthCard
      className="max-w-md"
      icon={ShieldCheck}
      title={t('auth.otpVerify')}
      description={t('auth.otpHint', { email })}
      footer={
        <p className="text-muted-foreground text-center text-sm">
          {t('auth.noCode')}{' '}
          <button
            type="button"
            className="text-brand hover:text-brand/80 disabled:pointer-events-none disabled:opacity-50 font-medium"
            onClick={handleResend}
            disabled={countdown > 0 || blocked || resending}
          >
            {t('auth.resendCode')}
            {countdown > 0 && ` (${countdown}s)`}
          </button>
        </p>
      }
    >
      <form
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault()
          void handleVerify()
        }}
        aria-busy={verifying}
      >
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
              aria-label={`${t('auth.otpLabel')} ${index + 1}`}
              disabled={blocked || verifying}
              className="h-12 w-10 px-0 text-center text-lg font-semibold"
              onChange={(e) => handleChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              onPaste={handlePaste}
              onFocus={(e) => e.target.select()}
            />
          ))}
        </div>

        {blocked && (
          <p className="text-destructive text-center text-sm">{t('auth.otpBlockedHint')}</p>
        )}

        <Button
          type="submit"
          size="lg"
          className="h-11 w-full"
          disabled={code.length !== CODE_LENGTH || verifying || blocked}
          aria-busy={verifying}
        >
          {verifying && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
          {t('auth.verify')}
        </Button>
      </form>
    </AuthCard>
  )
}
