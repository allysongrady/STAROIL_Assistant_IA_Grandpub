// Forgot password page: request a reset OTP by email address.
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { KeyRound, LoaderCircle, Send } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/components/ui/toast'
import { ApiError } from '@/lib'
import { forgotPassword } from '@/pages/auth/login/services'
import { ROUTE_PATHS } from '@/routes/routes'
import { AuthCard } from '@/pages/auth/components'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function ForgotPasswordPage() {
  const { t } = useTranslation()
  const { toast, error } = useToast()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [emailError, setEmailError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const value = email.trim()

    if (!EMAIL_PATTERN.test(value)) {
      setEmailError(t('auth.errorEmail'))
      return
    }

    setEmailError(null)
    setSending(true)

    try {
      await forgotPassword(value)
      toast.success(t('auth.forgotSent'))
      navigate(ROUTE_PATHS.auth.otpVerify, { state: { email: value }, replace: true })
    } catch (caught) {
      error(
        t('auth.forgotError'),
        caught instanceof ApiError ? caught.message : undefined,
      )
    } finally {
      setSending(false)
    }
  }

  return (
    <AuthCard
      className="max-w-md"
      icon={KeyRound}
      title={t('auth.forgotPassword')}
      description={t('auth.forgotSubtitle')}
      footer={
        <Link
          to={ROUTE_PATHS.auth.login}
          className="text-brand text-sm font-medium hover:underline"
        >
          {t('auth.backToLogin')}
        </Link>
      }
    >
      <form onSubmit={handleSubmit} className="grid gap-4" aria-busy={sending} noValidate>
        <div className="grid gap-2">
          <Label htmlFor="email">{t('auth.email')}</Label>
          <Input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="email@exemple.com"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value)
              setEmailError(null)
            }}
            aria-invalid={!!emailError}
            aria-describedby={emailError ? 'email-error' : undefined}
            disabled={sending}
            className="h-11"
          />
          {emailError && (
            <p id="email-error" role="alert" className="text-destructive text-xs">
              {emailError}
            </p>
          )}
        </div>

        <Button type="submit" size="lg" disabled={sending} className="h-11 w-full">
          {sending ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="size-4" aria-hidden="true" />
          )}
          {t('auth.sendReset')}
        </Button>
      </form>
    </AuthCard>
  )
}
