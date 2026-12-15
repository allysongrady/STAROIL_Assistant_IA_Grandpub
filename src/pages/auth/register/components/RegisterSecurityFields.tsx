// Security step fields: login password + confirmation.
//
// The inscription endpoint rejects the request (400) without a password, so
// it is collected here on its own step, after the identity/company details.
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Eye, EyeOff, Lock } from 'lucide-react'

import { InputField } from '@/components/forms'

import { REGISTER_LIMITS } from '../constants'
import type { RegisterFieldChange, RegisterFormValues } from '../types'

interface RegisterSecurityFieldsProps {
  form: RegisterFormValues
  errors: Record<string, string | undefined>
  onChange: RegisterFieldChange
}

export function RegisterSecurityFields({
  form,
  errors,
  onChange,
}: RegisterSecurityFieldsProps) {
  const { t } = useTranslation()
  const [showPassword, setShowPassword] = useState(false)

  const togglePassword = () => setShowPassword((prev) => !prev)

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <InputField
        id="register-field-password"
        name="password"
        label={t('auth.password')}
        required
        error={errors.password}
        icon={Lock}
        type={showPassword ? 'text' : 'password'}
        maxLength={REGISTER_LIMITS.password}
        autoComplete="new-password"
        value={form.password}
        onChange={(event) => onChange('password', event.target.value)}
        rightAction={{
          icon: showPassword ? EyeOff : Eye,
          onClick: togglePassword,
        }}
      />
      <InputField
        id="register-field-confirmPassword"
        name="confirmPassword"
        preventClipboard
        label={t('auth.confirmPassword')}
        required
        error={errors.confirmPassword}
        icon={Lock}
        type={showPassword ? 'text' : 'password'}
        maxLength={REGISTER_LIMITS.password}
        autoComplete="new-password"
        value={form.confirmPassword}
        onChange={(event) => onChange('confirmPassword', event.target.value)}
        rightAction={{
          icon: showPassword ? EyeOff : Eye,
          onClick: togglePassword,
        }}
      />
    </div>
  )
}
