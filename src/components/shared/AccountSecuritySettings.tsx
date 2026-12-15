import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { KeyRound } from 'lucide-react'
import { PasswordStrength } from '@/components/common'
import { InputField } from '@/components/forms'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/components/ui/toast'
import { ApiError } from '@/lib'
import { useChangePassword } from '@/pages/profile/hooks'
import { mockApi } from '@/services/mock'
import { useUser } from '@/services/queries'

export function AccountSecuritySettings() {
  const { t } = useTranslation()
  const { toast } = useToast()
  const { data: user } = useUser()
  const changePassword = useChangePassword()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordErrors, setPasswordErrors] = useState<Record<string, string>>({})
  const [savingPassword, setSavingPassword] = useState(false)
  const [currentPin, setCurrentPin] = useState('')
  const [newPin, setNewPin] = useState('')
  const [confirmPin, setConfirmPin] = useState('')
  const [pinErrors, setPinErrors] = useState<Record<string, string>>({})
  const [savingPin, setSavingPin] = useState(false)

  const passwordSchema = z
    .object({
      current: z.string().min(8, t('settings.errorCurrent')),
      next: z.string().min(8, t('settings.errorPassword')),
      confirm: z.string().min(1, t('settings.errorConfirm')),
    })
    .refine((data) => data.next === data.confirm, {
      message: t('settings.errorMismatch'),
      path: ['confirm'],
    })

  const pinSchema = z
    .object({
      current: z.string().length(4, t('settings.errorPin')),
      next: z.string().length(4, t('settings.errorPin')),
      confirm: z.string().length(4, t('settings.errorPin')),
    })
    .refine((data) => data.next === data.confirm, {
      message: t('settings.errorMismatch'),
      path: ['confirm'],
    })

  const fieldError = (errors: Record<string, string>, key: string) =>
    errors[key] ? (
      <p className="text-destructive text-xs">{errors[key]}</p>
    ) : null

  const handleChangePassword = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault()
    if (!user) return

    const result = passwordSchema.safeParse({
      current: currentPassword,
      next: newPassword,
      confirm: confirmPassword,
    })
    if (!result.success) {
      const fieldErrors: Record<string, string> = {}
      for (const issue of result.error.issues) {
        if (issue.path[0]) fieldErrors[issue.path[0] as string] = issue.message
      }
      setPasswordErrors(fieldErrors)
      return
    }

    setPasswordErrors({})
    setSavingPassword(true)
    try {
      await changePassword.mutateAsync({
        userId: user.id,
        values: {
          oldPassword: result.data.current,
          newPassword: result.data.next,
        },
      })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      toast.success(t('settings.passwordChanged'))
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : t('settings.formError'),
      )
    } finally {
      setSavingPassword(false)
    }
  }

  const handleChangePin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const result = pinSchema.safeParse({
      current: currentPin,
      next: newPin,
      confirm: confirmPin,
    })
    if (!result.success) {
      const fieldErrors: Record<string, string> = {}
      for (const issue of result.error.issues) {
        if (issue.path[0]) fieldErrors[issue.path[0] as string] = issue.message
      }
      setPinErrors(fieldErrors)
      return
    }

    setPinErrors({})
    setSavingPin(true)
    try {
      await mockApi.changePassword()
      setCurrentPin('')
      setNewPin('')
      setConfirmPin('')
      toast.success(t('settings.pinChanged'))
    } catch {
      toast.error(t('settings.formError'))
    } finally {
      setSavingPin(false)
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>{t('settings.passwordTitle')}</CardTitle>
          <CardDescription>{t('settings.passwordSubtitle')}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleChangePassword} className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="account-currentPassword">
                {t('settings.currentPassword')}
              </Label>
              <Input
                id="account-currentPassword"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                aria-invalid={!!passwordErrors.current}
              />
              {fieldError(passwordErrors, 'current')}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="account-newPassword">
                {t('settings.newPassword')}
              </Label>
              <Input
                id="account-newPassword"
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                aria-invalid={!!passwordErrors.next}
              />
              <PasswordStrength password={newPassword} />
              {fieldError(passwordErrors, 'next')}
            </div>
            <InputField
              id="account-confirmPassword"
              label={t('settings.confirmPassword')}
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              error={passwordErrors.confirm}
              preventClipboard
              wrapperClassName="grid gap-2 space-y-0"
            />
            <Button type="submit" disabled={savingPassword || !user}>
              <KeyRound className="size-4" aria-hidden="true" />
              {t('settings.change')}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('settings.pinTitle')}</CardTitle>
          <CardDescription>{t('settings.pinSubtitle')}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleChangePin} className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="account-currentPin">{t('settings.currentPin')}</Label>
              <Input
                id="account-currentPin"
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={currentPin}
                onChange={(event) => setCurrentPin(event.target.value)}
                aria-invalid={!!pinErrors.current}
              />
              {fieldError(pinErrors, 'current')}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="account-newPin">{t('settings.newPin')}</Label>
              <Input
                id="account-newPin"
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={newPin}
                onChange={(event) => setNewPin(event.target.value)}
                aria-invalid={!!pinErrors.next}
              />
              {fieldError(pinErrors, 'next')}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="account-confirmPin">{t('settings.confirmPin')}</Label>
              <Input
                id="account-confirmPin"
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={confirmPin}
                onChange={(event) => setConfirmPin(event.target.value)}
                aria-invalid={!!pinErrors.confirm}
              />
              {fieldError(pinErrors, 'confirm')}
            </div>
            <Button type="submit" disabled={savingPin}>
              <KeyRound className="size-4" aria-hidden="true" />
              {t('settings.change')}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
