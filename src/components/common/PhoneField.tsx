// Champ téléphone avec sélecteur de pays et indicatif dynamique
// (react-international-phone, mêmes styles que l'inscription).
// Contrôle : le nombre de chiffres ne doit pas dépasser la longueur du
// format national du pays sélectionné — sinon bordure rouge + message.
// Le <input type="hidden"> expose la valeur au FormData parent.
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { defaultCountries, PhoneInput, type CountryIso2, type ParsedCountry } from 'react-international-phone'
import { cn } from '@/lib/utils'

interface PhoneFieldProps {
  id?: string
  name?: string
  value: string
  onChange: (value: string) => void
  defaultCountry?: CountryIso2
  invalid?: boolean
  placeholder?: string
}

/** Nombre max de chiffres nationaux d'après le pattern du pays (les `.`). */
function maxNationalDigits(country: ParsedCountry | undefined): number {
  const format = country?.format
  const patterns =
    typeof format === 'string' ? [format] : format ? Object.values(format) : []
  const counts = patterns.map((pattern) => (pattern.match(/\./g) ?? []).length)
  const max = Math.max(0, ...counts)
  return max > 0 ? max : 15
}

function findCountry(iso2: CountryIso2): ParsedCountry | undefined {
  const entry = defaultCountries.find((country) => country[1] === iso2)
  if (!entry) return undefined
  return {
    name: entry[0],
    iso2: entry[1],
    dialCode: entry[2],
    format: entry[3],
    priority: entry[4],
    areaCodes: entry[5],
  }
}

export function PhoneField({
  id,
  name,
  value,
  onChange,
  defaultCountry = 'sn',
  invalid = false,
  placeholder,
}: PhoneFieldProps) {
  const { t } = useTranslation()
  const [country, setCountry] = useState<ParsedCountry | undefined>(() =>
    findCountry(defaultCountry),
  )
  const [inputValue, setInputValue] = useState('')

  const maxDigits = useMemo(() => maxNationalDigits(country), [country])
  const nationalDigits = useMemo(() => {
    const digits = inputValue.replace(/\D/g, '')
    const dial = (country?.dialCode ?? '').replace(/\D/g, '')
    const national = dial && digits.startsWith(dial) ? digits.slice(dial.length) : digits
    return national.length
  }, [inputValue, country])

  const tooLong = nationalDigits > maxDigits
  const showError = invalid || tooLong

  return (
    <div>
      <div className={cn('phone-number-field', showError && 'phone-number-field-invalid')}>
        {name && <input type="hidden" name={name} value={value} />}
        <PhoneInput
          defaultCountry={defaultCountry}
          value={value}
          onChange={(phone, meta) => {
            setCountry(meta.country)
            setInputValue(meta.inputValue)
            onChange(phone)
          }}
          inputProps={{ id, placeholder }}
        />
      </div>
      {tooLong && (
        <p role="alert" className="text-destructive mt-1 text-xs">
          {t('common.phoneTooLong', { max: maxDigits })}
        </p>
      )}
    </div>
  )
}
