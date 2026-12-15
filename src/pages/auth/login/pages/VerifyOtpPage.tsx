import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useRef, useState } from 'react'
import { AlertCircle, Check } from 'lucide-react'
import { Controller, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { APP_ROUTES } from '../../../constants'
import { verifyOtpSchema } from '../constants/validation'
import { forgotPassword as forgotPasswordRequest, verifyOtp as verifyOtpRequest } from '../services'
import type { VerifyOtpFormValues } from '../types'

// Six individual digit inputs that auto-advance and accept paste.
function OtpInput({
  value,
  onChange,
  onBlur,
  ariaInvalid,
}: {
  value: string
  onChange: (value: string) => void
  onBlur: () => void
  ariaInvalid?: boolean
}) {
  const { t } = useTranslation()
  const refs = useRef<Array<HTMLInputElement | null>>([])

  const applyDigits = (index: number, raw: string) => {
    const digits = raw.replace(/\D/g, '')
    if (digits.length === 0) return
    const next = value.split('').slice(0, 6)
    digits.split('').slice(0, 6 - index).forEach((digit, offset) => {
      next[index + offset] = digit
    })
    onChange(next.join(''))
    const focusIndex = Math.min(index + digits.length, 5)
    refs.current[focusIndex]?.focus()
  }

  const handleKeyDown = (index: number, event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace' && value[index] === '' && index > 0) {
      refs.current[index - 1]?.focus()
    }
  }

  return (
    <div className="grid grid-cols-6 gap-1.5">
      {Array.from({ length: 6 }, (_, index) => (
        <Input
          key={index}
          ref={(element) => {
            refs.current[index] = element
          }}
          value={value[index] ?? ''}
          onChange={(event) => applyDigits(index, event.target.value)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          onFocus={(event) => event.target.select()}
          onPaste={(event) => {
            event.preventDefault()
            applyDigits(index, event.clipboardData.getData('text'))
          }}
          onBlur={onBlur}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={1}
          autoFocus={index === 0}
          aria-label={`${t('auth.verifyOtp')} ${index + 1}`}
          aria-invalid={ariaInvalid}
          className="h-12 w-full min-w-0 rounded-lg text-center text-2xl font-semibold md:h-14"
        />
      ))}
    </div>
  )
}

// Public OTP verification page.
// Reads the email entered on the forgot-password page from navigation state.
export function VerifyOtpPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const email = (location.state as { email?: string } | null)?.email ?? ''

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isResending, setIsResending] = useState(false)
  const [resendCooldown, setResendCooldown] = useState(30)

  const { control, handleSubmit } = useForm<VerifyOtpFormValues>({
    resolver: zodResolver(verifyOtpSchema),
    defaultValues: { otp: '' },
  })

  useEffect(() => {
    if (resendCooldown <= 0) return
    const timer = window.setInterval(() => {
      setResendCooldown((seconds) => Math.max(seconds - 1, 0))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [resendCooldown])

  const onSubmit = handleSubmit(async (values) => {
    setIsSubmitting(true)
    try {
      await verifyOtpRequest(email, values.otp)
      navigate(APP_ROUTES.resetPassword, { replace: true, state: { email, otp: values.otp } })
    } catch (error) {
      toast.error(
        error instanceof Error && error.message.trim().length > 0
          ? error.message
          : t('auth.verifyOtpFailed'),
      )
    } finally {
      setIsSubmitting(false)
    }
  })

  const handleResend = async () => {
    setIsResending(true)
    try {
      await forgotPasswordRequest(email)
      setResendCooldown(30)
      toast.success(t('auth.otpSent'))
    } catch (error) {
      toast.error(
        error instanceof Error && error.message.trim().length > 0
          ? error.message
          : t('auth.forgotPasswordFailed'),
      )
    } finally {
      setIsResending(false)
    }
  }

  if (email.trim().length === 0) {
    return (
      <div className="flex flex-col gap-3">
        <div
          role="alert"
          className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          <AlertCircle className="size-4" />
          <span>{t('auth.otpMissingEmail')}</span>
        </div>
        <Link to={APP_ROUTES.forgotPassword} className="text-center text-sm text-primary hover:underline">
          {t('auth.forgotPassword')}
        </Link>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      <p className="m-0 text-sm text-muted-foreground">{t('auth.verifyOtpDescription')}</p>
      <p className="m-0 text-sm font-medium text-foreground">{email}</p>

      <Controller
        name="otp"
        control={control}
        render={({ field, fieldState }) => (
          <div className="flex flex-col gap-1">
            <OtpInput
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              ariaInvalid={fieldState.error != null}
            />
            {fieldState.error != null && (
              <p className="text-destructive text-sm">{fieldState.error.message}</p>
            )}
          </div>
        )}
      />

      <Button type="submit" disabled={isSubmitting} className="w-full">
        <Check className="size-4" />
        {t('auth.verifyOtp')}
      </Button>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleResend}
          disabled={isResending || resendCooldown > 0}
          className="text-sm text-primary hover:underline disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isResending
            ? t('auth.sending')
            : resendCooldown > 0
              ? `${t('auth.resendOtp')} (${resendCooldown}s)`
              : t('auth.resendOtp')}
        </button>
        <Link to={APP_ROUTES.forgotPassword} className="text-sm text-primary hover:underline">
          {t('auth.forgotPassword')}
        </Link>
      </div>
    </form>
  )
}
