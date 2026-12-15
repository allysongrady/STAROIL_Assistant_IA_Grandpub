import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { Mail, Send } from 'lucide-react'
import { Controller, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { InputField } from '@/components/forms'
import { Button } from '@/components/ui/button'
import { APP_ROUTES } from '../../../constants'
import { forgotPasswordSchema } from '../constants/validation'
import { forgotPassword as forgotPasswordRequest } from '../services'
import type { ForgotPasswordFormValues } from '../types'

// Public forgot-password page backed by the request-OTP endpoint.
export function ForgotPasswordPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()

  const [isSubmitting, setIsSubmitting] = useState(false)

  const { control, handleSubmit } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  })

  const onSubmit = handleSubmit(async (values) => {
    setIsSubmitting(true)
    try {
      await forgotPasswordRequest(values.email)
      toast.success(t('auth.otpSent'))
      navigate(APP_ROUTES.verifyOtp, { state: { email: values.email } })
    } catch (error) {
      toast.error(
        error instanceof Error && error.message.trim().length > 0
          ? error.message
          : t('auth.forgotPasswordFailed'),
      )
    } finally {
      setIsSubmitting(false)
    }
  })

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      <p className="m-0 text-sm text-muted-foreground">{t('auth.forgotPasswordDescription')}</p>

      <Controller
        name="email"
        control={control}
        render={({ field, fieldState }) => (
          <InputField
            {...field}
            id="forgot-email"
            label={t('auth.email')}
            type="email"
            required
            icon={Mail}
            autoComplete="email"
            placeholder="name@example.com"
            error={fieldState.error?.message}
          />
        )}
      />

      <Button type="submit" disabled={isSubmitting} className="w-full">
        <Send className="size-4" />
        {t('auth.sendResetOtp')}
      </Button>

      <Link to={APP_ROUTES.login} className="text-center text-sm text-primary hover:underline">
        {t('auth.backToLogin')}
      </Link>
    </form>
  )
}
