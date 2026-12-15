import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { AlertCircle, Check, CheckCircle2, Lock } from 'lucide-react'
import { Controller, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router-dom'
import { toast } from 'sonner'
import { InputField } from '@/components/forms'
import { Button } from '@/components/ui/button'
import { APP_ROUTES } from '../../../constants'
import { resetPasswordSchema } from '../constants/validation'
import { resetPassword as resetPasswordRequest } from '../services'
import type { ResetPasswordFormValues } from '../types'

// Public reset-password page.
// Reads the email and OTP captured on the verify-otp page from navigation state.
export function ResetPasswordPage() {
  const { t } = useTranslation()
  const location = useLocation()
  const { email, otp } = (location.state as { email?: string; otp?: string } | null) ?? {}

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)

  const { control, handleSubmit } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  })

  const onSubmit = handleSubmit(async (values) => {
    if (email == null || otp == null) {
      return
    }
    setIsSubmitting(true)
    try {
      await resetPasswordRequest(email, otp, values.password)
      setIsSuccess(true)
      toast.success(t('auth.passwordUpdated'))
    } catch (error) {
      toast.error(
        error instanceof Error && error.message.trim().length > 0
          ? error.message
          : t('auth.resetPasswordFailed'),
      )
    } finally {
      setIsSubmitting(false)
    }
  })

  if (isSuccess) {
    return (
      <div className="flex flex-col gap-3">
        <div
          role="status"
          className="flex items-center gap-2 rounded-md border border-primary/30 bg-primary/10 px-3 py-2 text-sm text-primary"
        >
          <CheckCircle2 className="size-4" />
          <span>{t('auth.passwordUpdated')}</span>
        </div>
        <Link to={APP_ROUTES.login} className="text-center text-sm text-primary hover:underline">
          {t('auth.backToLogin')}
        </Link>
      </div>
    )
  }

  if (email == null || otp == null || email.trim().length === 0 || otp.trim().length === 0) {
    return (
      <div className="flex flex-col gap-3">
        <div
          role="alert"
          className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          <AlertCircle className="size-4" />
          <span>{t('auth.invalidResetToken')}</span>
        </div>
        <p className="m-0 text-sm text-muted-foreground">{t('auth.invalidResetTokenDescription')}</p>
        <Link to={APP_ROUTES.forgotPassword} className="text-center text-sm text-primary hover:underline">
          {t('auth.forgotPassword')}
        </Link>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      <p className="m-0 text-sm text-muted-foreground">{t('auth.resetPasswordDescription')}</p>

      <Controller
        name="password"
        control={control}
        render={({ field, fieldState }) => (
          <InputField
            {...field}
            id="reset-password"
            label={t('auth.newPassword')}
            type="password"
            required
            icon={Lock}
            autoComplete="new-password"
            placeholder="••••••••"
            error={fieldState.error?.message}
          />
        )}
      />
      <Controller
        name="confirmPassword"
        control={control}
        render={({ field, fieldState }) => (
          <InputField
            {...field}
            id="reset-confirmPassword"
            label={t('auth.confirmPassword')}
            type="password"
            required
            icon={Lock}
            autoComplete="new-password"
            placeholder="••••••••"
            preventClipboard
            error={fieldState.error?.message}
          />
        )}
      />

      <Button type="submit" disabled={isSubmitting} className="w-full">
        <Check className="size-4" />
        {t('auth.updatePassword')}
      </Button>

      <Link to={APP_ROUTES.login} className="text-center text-sm text-primary hover:underline">
        {t('auth.backToLogin')}
      </Link>
    </form>
  )
}
