// Company tab fields: mirrors the `Client` serializer of the backend.
import { useTranslation } from 'react-i18next'
import { Building2, FileText, Mail, UserRound } from 'lucide-react'

import { InputField, PhoneField } from '@/components/forms'

import { REGISTER_LIMITS } from '../constants'
import type { RegisterFieldChange, RegisterFormValues } from '../types'

interface RegisterCompanyFieldsProps {
  form: RegisterFormValues
  errors: Record<string, string | undefined>
  onChange: RegisterFieldChange
}

export function RegisterCompanyFields({
  form,
  errors,
  onChange,
}: RegisterCompanyFieldsProps) {
  const { t } = useTranslation()

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <InputField
        id="register-field-raison_sociale"
        name="raison_sociale"
        label={t('register.raisonSociale')}
        required
        error={errors.raison_sociale}
        icon={Building2}
        maxLength={REGISTER_LIMITS.company}
        autoComplete="organization"
        placeholder={t('register.placeholders.raisonSociale')}
        value={form.raison_sociale}
        onChange={(event) => onChange('raison_sociale', event.target.value)}
      />
      <InputField
        id="register-field-numero_nif"
        name="numero_nif"
        label={t('register.numeroNif')}
        error={errors.numero_nif}
        icon={FileText}
        maxLength={REGISTER_LIMITS.nif}
        placeholder={t('register.placeholders.numeroNif')}
        value={form.numero_nif}
        onChange={(event) => onChange('numero_nif', event.target.value)}
      />
      <InputField
        id="register-field-contact_nom"
        name="contact_nom"
        label={t('register.contactNom')}
        required
        error={errors.contact_nom}
        icon={UserRound}
        maxLength={REGISTER_LIMITS.contactName}
        autoComplete="name"
        placeholder={t('register.placeholders.contactNom')}
        value={form.contact_nom}
        onChange={(event) => onChange('contact_nom', event.target.value)}
      />
      <PhoneField
        id="register-field-contact_telephone"
        name="contact_telephone"
        label={t('register.contactTelephone')}
        required
        error={errors.contact_telephone}
        value={form.contact_telephone}
        onChange={(value) => onChange('contact_telephone', value)}
      />
      <InputField
        id="register-field-contact_email"
        name="contact_email"
        label={t('register.contactEmail')}
        required
        error={errors.contact_email}
        icon={Mail}
        type="email"
        maxLength={REGISTER_LIMITS.email}
        placeholder={t('register.placeholders.contactEmail')}
        value={form.contact_email}
        onChange={(event) => onChange('contact_email', event.target.value)}
      />
      <InputField
        id="register-field-confirmContact_email"
        name="confirmContact_email"
        preventClipboard
        label={t('register.confirmContactEmail')}
        required
        error={errors.confirmContact_email}
        icon={Mail}
        type="email"
        maxLength={REGISTER_LIMITS.email}
        placeholder={t('register.placeholders.confirmContactEmail')}
        value={form.confirmContact_email}
        onChange={(event) => onChange('confirmContact_email', event.target.value)}
      />
    </div>
  )
}
