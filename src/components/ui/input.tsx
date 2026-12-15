// Input component (shadcn/ui new-york style).
import type { ChangeEvent, ComponentProps } from 'react'
import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/lib/utils'

interface InputProps extends ComponentProps<'input'> {
  /** Formate automatiquement les chiffres avec des espaces (ex: 077 100 770). */
  groupDigits?: boolean
}

function formatDigitsWithSpaces(value: string) {
  const digits = value.replace(/\D/g, '')
  if (!digits) return ''
  return digits.replace(/(\d{3})(?=\d)/g, '$1 ')
}

function Input({ className, placeholder, type, groupDigits, onChange, value, defaultValue, ...props }: InputProps) {
  const [showPassword, setShowPassword] = useState(false)
  const { t } = useTranslation()
  const isPassword = type === 'password'
  const shouldGroupDigits = groupDigits ?? type === 'number'

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (!shouldGroupDigits) {
      onChange?.(event)
      return
    }

    const input = event.target
    const raw = input.value.replace(/\D/g, '')
    const formatted = formatDigitsWithSpaces(input.value)
    const selectionStart = input.selectionStart ?? formatted.length
    const beforeSelection = input.value.slice(0, selectionStart)
    const digitsBefore = beforeSelection.replace(/\D/g, '').length

    input.value = formatted

    // Restore caret position accounting for added spaces
    let nextPos = 0
    let digitCount = 0
    while (digitCount < digitsBefore && nextPos < formatted.length) {
      if (/\d/.test(formatted[nextPos])) digitCount++
      nextPos++
    }
    if (digitCount === digitsBefore) {
      if (nextPos < formatted.length && formatted[nextPos] === ' ') nextPos++
    }

    requestAnimationFrame(() => {
      input.setSelectionRange(nextPos, nextPos)
    })

    if (onChange) {
      const syntheticEvent = {
        ...event,
        target: { ...input, value: raw },
        currentTarget: { ...input, value: raw },
      } as ChangeEvent<HTMLInputElement>
      onChange(syntheticEvent)
    }
  }

  const displayValue = shouldGroupDigits
    ? formatDigitsWithSpaces(value === undefined || value === null ? '' : String(value))
    : value

  const input = (
    <input
      type={shouldGroupDigits ? 'text' : isPassword && showPassword ? 'text' : type}
      inputMode={shouldGroupDigits ? 'numeric' : props.inputMode}
      pattern={shouldGroupDigits ? '[0-9 ]*' : props.pattern}
      data-slot="input"
      placeholder={
        isPassword
          ? placeholder ?? '•'.repeat(props.maxLength === 4 ? 4 : 8)
          : placeholder
      }
      className={cn(
        'file:text-foreground placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground dark:bg-input/30 border-input flex h-9 w-full min-w-0 rounded-md border bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
        'focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]',
        'aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive',
        isPassword && 'pr-10',
        className,
      )}
      {...props}
      value={shouldGroupDigits ? displayValue : value}
      defaultValue={shouldGroupDigits ? undefined : defaultValue}
      onChange={shouldGroupDigits ? handleChange : onChange}
    />
  )

  if (!isPassword) return input

  const VisibilityIcon = showPassword ? EyeOff : Eye

  return (
    <div className="relative w-full">
      {input}
      <button
        type="button"
        className="text-muted-foreground hover:text-foreground focus-visible:ring-ring absolute inset-y-0 right-0 flex items-center px-3 focus-visible:ring-2 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50"
        aria-label={t(showPassword ? 'common.hidePassword' : 'common.showPassword')}
        aria-pressed={showPassword}
        title={t(showPassword ? 'common.hidePassword' : 'common.showPassword')}
        disabled={props.disabled}
        onClick={() => setShowPassword((visible) => !visible)}
      >
        <VisibilityIcon className="size-4" aria-hidden="true" />
      </button>
    </div>
  )
}

export { Input }
