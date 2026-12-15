import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { PhoneInput, type CountryIso2 } from 'react-international-phone'
import { PhoneNumberUtil } from 'google-libphonenumber'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

// National significant digits allowed per country, after the dial code.
// Senegal (+221) = exactly 9 digits: a 10th digit (typed or pasted) is dropped.
// Countries absent from this table are left to the lib's default behavior.
const LENGTHS: Record<string, number> = {
  sn: 9,
  ci: 10,
  ml: 8,
  gn: 9,
  gm: 7,
}

const phoneUtil = PhoneNumberUtil.getInstance()

function isValidPhone(e164: string, iso2: string): boolean {
  try {
    return phoneUtil.isValidNumber(phoneUtil.parse(e164, iso2.toUpperCase()))
  } catch {
    return false
  }
}

interface PhoneFieldProps {
  id: string
  name: string
  label: string
  value?: string
  defaultValue?: string
  required?: boolean
  error?: string
  disabled?: boolean
  defaultCountry?: CountryIso2
  autoComplete?: string
  onChange?: (phone: string) => void
  /** Live validity so parent forms can gate their submit button. */
  onValidityChange?: (valid: boolean) => void
}

// Reusable phone input: per-country length cap + `google-libphonenumber`
// validation. The parent only ever receives a valid `+dial + digits` number
// (same format as before) or an empty string; the raw typing stays local so
// partial input is never wiped while typing. Style and markup are unchanged.
export function PhoneField({
  id,
  name,
  label,
  value,
  defaultValue = '',
  required,
  error,
  disabled,
  defaultCountry = 'sn',
  autoComplete = 'tel',
  onChange,
  onValidityChange,
}: PhoneFieldProps) {
  const { t } = useTranslation()
  const [display, setDisplay] = useState(value ?? defaultValue)
  const [invalid, setInvalid] = useState(false)
  const lastReported = useRef<string | null>(null)
  const errorId = `${id}-error`

  // External value changes (reset, initial load, another record) refresh the
  // display; values we reported ourselves are ignored to preserve typing.
  useEffect(() => {
    const external = value ?? defaultValue
    if (external !== lastReported.current) {
      lastReported.current = external
      setDisplay(external)
      setInvalid(false)
      // Empty is only valid when the field is optional (required is enforced
      // by the parent schema); a non-empty value must be a real number.
      onValidityChange?.(external === '' ? !required : isValidPhone(external, 'sn'))
    }
  }, [value, defaultValue, required, onValidityChange])

  const validationError = error ?? (invalid ? t('phone.invalidForCountry') : undefined)

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>
        {label}
        {required && <span className="text-destructive">*</span>}
      </Label>
      <PhoneInput
        defaultCountry={defaultCountry}
        preferredCountries={['sn', 'ci', 'ml', 'gn', 'gm']}
        value={display}
        name={name}
        required={required}
        disabled={disabled}
        inputProps={{
          id,
          type: 'tel',
          inputMode: 'tel',
          autoComplete,
          'aria-invalid': Boolean(validationError),
          'aria-describedby': validationError ? errorId : undefined,
        }}
        className={cn('phone-number-field', validationError && 'phone-number-field-invalid')}
        onChange={(nextPhone, meta) => {
          const iso2 = meta.country.iso2
          const dialCode = meta.country.dialCode
          const digits = nextPhone.replace(/\D/g, '')
          const withoutDial = digits.startsWith(dialCode)
            ? digits.slice(dialCode.length)
            : digits
          const max = LENGTHS[iso2]
          const national = max == null ? withoutDial : withoutDial.slice(0, max)
          const rebuilt = national.length > 0 ? `+${dialCode}${national}` : ''
          setDisplay(rebuilt)

          const ok = rebuilt !== '' && isValidPhone(rebuilt, iso2)
          // Empty stays silent (parent forms enforce required on submit);
          // a non-empty invalid number shows the message.
          setInvalid(rebuilt !== '' && !ok)
          onValidityChange?.(ok || (!required && rebuilt === ''))

          const gated = ok ? rebuilt : ''
          lastReported.current = gated
          onChange?.(gated)
        }}
      />
      {validationError && (
        <p id={errorId} className="text-destructive text-xs" role="alert">
          {validationError}
        </p>
      )}
    </div>
  )
}
