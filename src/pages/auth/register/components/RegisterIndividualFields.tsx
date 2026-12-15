// Individual tab fields: no company nor fiscal data.
import { useTranslation } from 'react-i18next'

import { TextareaField } from '@/components/forms'

import { REGISTER_LIMITS } from '../constants'
import type { RegisterFieldChange, RegisterFormValues } from '../types'

interface RegisterIndividualFieldsProps {
  form: RegisterFormValues
  errors: Record<string, string | undefined>
  onChange: RegisterFieldChange
}

export function RegisterIndividualFields({
  form,
  errors,
  onChange,
}: RegisterIndividualFieldsProps) {
  const { t } = useTranslation()

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <TextareaField
        id="register-field-adresse"
        name="adresse"
        wrapperClassName="sm:col-span-2"
        label={t('register.adresse')}
        error={errors.adresse}
        rows={2}
        maxLength={REGISTER_LIMITS.address}
        autoComplete="street-address"
        placeholder={t('register.placeholders.adresse')}
        value={form.adresse}
        onChange={(event) => onChange('adresse', event.target.value)}
      />
    </div>
  )
}
