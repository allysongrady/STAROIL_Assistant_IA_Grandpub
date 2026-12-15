// Identity fields shared by the `particulier` and `entreprise` tabs.
import { useTranslation } from 'react-i18next'
import { Mail, UserRound } from 'lucide-react'

import { InputField, PhoneField } from '@/components/forms'

import { REGISTER_LIMITS } from '../constants'
import type { RegisterFieldChange, RegisterFormValues } from '../types'

interface RegisterIdentityFieldsProps {
  form: RegisterFormValues
  errors: Record<string, string | undefined>
  onChange: RegisterFieldChange
}

export function RegisterIdentityFields({
  form,
  errors,
  onChange,
}: RegisterIdentityFieldsProps) {
  const { t } = useTranslation()

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <InputField
        id="register-field-firstName"
        name="firstName"
        label={t('register.firstName')}
        required
        error={errors.firstName}
        icon={UserRound}
        maxLength={REGISTER_LIMITS.name}
        autoComplete="given-name"
        placeholder={t('register.placeholders.firstName')}
        value={form.firstName}
        onChange={(event) => onChange('firstName', event.target.value)}
      />
      <InputField
        id="register-field-lastName"
        name="lastName"
        label={t('register.lastName')}
        required
        error={errors.lastName}
        icon={UserRound}
        maxLength={REGISTER_LIMITS.name}
        autoComplete="family-name"
        placeholder={t('register.placeholders.lastName')}
        value={form.lastName}
        onChange={(event) => onChange('lastName', event.target.value)}
      />
      <PhoneField
        id="register-field-phone"
        name="phone"
        label={t('register.phone')}
        required
        error={errors.phone}
        value={form.phone}
        onChange={(value) => onChange('phone', value)}
      />
      <InputField
        id="register-field-email"
        name="email"
        label={t('register.email')}
        required
        error={errors.email}
        icon={Mail}
        type="email"
        maxLength={REGISTER_LIMITS.email}
        autoComplete="email"
        placeholder={t('register.placeholders.email')}
        value={form.email}
        onChange={(event) => onChange('email', event.target.value)}
      />
      <InputField
        id="register-field-confirmEmail"
        name="confirmEmail"
        preventClipboard
        label={t('register.confirmEmail')}
        required
        error={errors.confirmEmail}
        icon={Mail}
        type="email"
        maxLength={REGISTER_LIMITS.email}
        autoComplete="email"
        placeholder={t('register.placeholders.confirmEmail')}
        value={form.confirmEmail}
        onChange={(event) => onChange('confirmEmail', event.target.value)}
      />
    </div>
  )
}
