import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { LoaderCircle, LogIn } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { useToast } from '@/components/ui/toast'
import { ApiError, ApiNetworkError } from '@/lib'
import { ROUTE_PATHS } from '@/routes/routes'
import { queryKeys } from '@/services/queries'
import { AuthCard } from '@/pages/auth/components'
import { login as loginRequest } from '../services'

/** Ne jamais afficher un message technique brut (timeout proxy, etc.) à l'utilisateur. */
function loginFailureMessage(caught: unknown, t: (key: string) => string): string {
  if (caught instanceof ApiNetworkError) {
    return caught.failure === 'offline' ? t('auth.loginOffline') : t('auth.loginTimeout')
  }
  if (caught instanceof ApiError) {
    const technical = caught.message.trim().toLowerCase()
    if (/time\s*-?\s*out|timeout|timed?\s*out|etimedout|délai|delai|expired/.test(technical)) {
      return t('auth.loginTimeout')
    }
    return caught.message
  }
  return t('auth.loginError')
}

export function LoginPage() {
  const { t } = useTranslation()
  const { toast, error } = useToast()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [remember, setRemember] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitting(true)

    try {
      const formData = new FormData(event.currentTarget)
      const identifier = String(formData.get('identifier') ?? '').trim()
      const password = String(formData.get('password') ?? '')
      const result = await loginRequest({
        email: identifier,
        password,
        rememberMe: remember,
      })

      queryClient.clear()
      queryClient.setQueryData(queryKeys.user, result.user)
      toast.success(t('auth.loginSuccess'))

      // Always land on the connected user's client-space home after login.
      // ClientSpaceRedirect sends entreprise and particulier users to their
      // respective dashboards instead of replaying a stale account-page URL.
      navigate(ROUTE_PATHS.client.root, { replace: true })
    } catch (caught) {
      error(loginFailureMessage(caught, t))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthCard
      className="max-w-md"
      icon={LogIn}
      title={t('auth.login')}
      description={t('auth.loginSubtitle')}
      footer={
        <>
          <span className="text-muted-foreground text-sm">{t('auth.noAccount')} 
            <Link
              to={ROUTE_PATHS.auth.register}
              className="text-brand text-sm font-medium hover:underline ml-1"
            >
              {t('auth.register')}
            </Link>
          </span>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="grid gap-4" aria-busy={submitting}>
        <div className="grid gap-2">
          <Label htmlFor="identifier">{t('auth.identifier')}</Label>
          <Input
            id="identifier"
            name="identifier"
            type="text"
            placeholder="email@exemple.com"
            autoComplete="username"
            required
            disabled={submitting}
            className="h-11"
          />
        </div>

        <div className="grid gap-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">{t('auth.password')}</Label>
            <Link
              to={ROUTE_PATHS.auth.forgotPassword}
              className="text-brand hover:text-brand/80 text-sm"
            >
              {t('auth.forgotPassword')}
            </Link>
          </div>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            disabled={submitting}
            className="h-11"
          />
        </div>

        <div className="flex items-center gap-2">
          <Switch
            id="remember"
            checked={remember}
            onCheckedChange={setRemember}
            disabled={submitting}
          />
          <Label htmlFor="remember" className="text-muted-foreground cursor-pointer font-normal">
            {t('auth.rememberMe')}
          </Label>
        </div>

        <Button type="submit" size="lg" disabled={submitting} className="mt-1 h-11 w-full">
          {submitting && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
          {t('auth.submit')}
        </Button>
      </form>
    </AuthCard>
  )
}
