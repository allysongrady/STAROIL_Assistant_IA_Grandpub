// Reset password page: new password with confirmation.
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { LoaderCircle, LockKeyhole } from 'lucide-react'

import { PasswordStrength } from '@/components/common'
import { InputField } from '@/components/forms'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/components/ui/toast'
import { ApiError } from '@/lib'
import { resetPassword } from '@/pages/auth/login/services'
import { ROUTE_PATHS } from '@/routes/routes'
import { AuthCard } from '@/pages/auth/components'

interface ResetLocationState {
  email?: string
  otp?: string
}

export function ResetPasswordPage() {
  const { t } = useTranslation()
  const { toast, error } = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const { email = '', otp = '' } = (location.state as ResetLocationState | null) ?? {}
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)

  const schema = z
    .object({
      password: z.string().min(8, t('register.errorPassword')),
      confirm: z.string().min(1, t('register.errorConfirm')),
    })
    .refine((data) => data.password === data.confirm, {
      message: t('register.errorConfirm'),
      path: ['confirm'],
    })

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const result = schema.safeParse({ password, confirm })

    if (!result.success) {
      const fieldErrors: Record<string, string> = {}
      for (const issue of result.error.issues) {
        if (issue.path[0]) fieldErrors[issue.path[0] as string] = issue.message
      }
      setErrors(fieldErrors)
      return
    }

    setErrors({})
    setSubmitting(true)

    try {
      await resetPassword(email, otp, password)
      toast.success(t('auth.resetSuccess'))
      navigate(ROUTE_PATHS.auth.login, { replace: true })
    } catch (caught) {
      error(
        t('auth.resetError'),
        caught instanceof ApiError ? caught.message : undefined,
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (!email || !otp) {
    return <Navigate to={ROUTE_PATHS.auth.forgotPassword} replace />
  }

  return (
    <AuthCard
      className="max-w-md"
      icon={LockKeyhole}
      title={t('auth.resetPassword')}
      description={t('auth.resetSubtitle')}
      footer={
        <Link
          to={ROUTE_PATHS.auth.login}
          className="text-brand text-sm font-medium hover:underline"
        >
          {t('auth.backToLogin')}
        </Link>
      }
    >
      <form onSubmit={handleSubmit} className="grid gap-4" aria-busy={submitting} noValidate>
        <div className="grid gap-2">
          <Label htmlFor="password">{t('auth.newPassword')}</Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value)
              setErrors((prev) => ({ ...prev, password: '' }))
            }}
            aria-invalid={!!errors.password}
            disabled={submitting}
            className="h-11"
          />
          <PasswordStrength password={password} />
          {errors.password && <p className="text-destructive text-xs">{errors.password}</p>}
        </div>

        <InputField
          id="confirm"
          name="confirm"
          label={t('auth.confirmPassword')}
          type="password"
          autoComplete="new-password"
          placeholder="••••••••"
          value={confirm}
          onChange={(e) => {
            setConfirm(e.target.value)
            setErrors((prev) => ({ ...prev, confirm: '' }))
          }}
          error={errors.confirm}
          disabled={submitting}
          preventClipboard
          wrapperClassName="grid gap-2 space-y-0"
          className="h-11"
        />

        <Button type="submit" size="lg" disabled={submitting} className="h-11 w-full">
          {submitting && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
          {t('auth.continue')}
        </Button>
      </form>
    </AuthCard>
  )
}
