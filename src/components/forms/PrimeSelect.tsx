// PrimeReact v10 dropdown field, styled like the design-system fields
// (same height, borders, radius 5px, focus/disabled/error states).
//
// Same props as the former `SelectField` so call sites stay unchanged.
// Values stay plain strings (`optionValue`), identical to the payloads
// sent before.
import { useTranslation } from 'react-i18next'
import { ChevronDown, type LucideIcon } from 'lucide-react'
import { Dropdown } from 'primereact/dropdown'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

export interface PrimeSelectOption {
  value: string
  label: string
  disabled?: boolean
}

interface PrimeSelectFieldProps {
  id: string
  label: string
  required?: boolean
  error?: string
  icon?: LucideIcon
  placeholder?: string
  value: string
  options: PrimeSelectOption[]
  onValueChange: (value: string) => void
  wrapperClassName?: string
  disabled?: boolean
  /**
   * Where the overlay panel is mounted. Keep the default (`body`) inside the
   * custom `Modal`; use `self` inside a Radix `Dialog`, which sets
   * `pointer-events: none` on `body` and makes a body-portaled panel unclickable.
   */
  appendTo?: 'self' | HTMLElement
}

export function PrimeSelectField({
  id,
  label,
  required,
  error,
  icon: Icon,
  placeholder,
  value,
  options,
  onValueChange,
  wrapperClassName,
  disabled,
  appendTo = document.body,
}: PrimeSelectFieldProps) {
  const { t } = useTranslation()

  const resolvedOptions =
    placeholder !== undefined && !required
      ? [{ value: '', label: placeholder }, ...options]
      : options

  return (
    <div className={cn('space-y-2 ', wrapperClassName)}>
      <Label htmlFor={id}>
        {label}
        {required && <span className="text-destructive">*</span>}
      </Label>
      <div className={cn('relative', Icon && 'pl-9')}>
        {Icon && (
          <Icon
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2"
            aria-hidden="true"
          />
        )}
        <Dropdown
          inputId={id}
          value={value === '' ? undefined : value}
          options={resolvedOptions}
          optionLabel="label"
          optionValue="value"
          optionDisabled="disabled"
          placeholder={placeholder}
          emptyMessage={t('common.noResults')}
          onChange={(event) => onValueChange(String(event.value ?? ''))}
          disabled={disabled}
          invalid={Boolean(error)}
          appendTo={appendTo}
          dropdownIcon={<ChevronDown className="size-4" aria-hidden="true" />}
          panelClassName="rounded-md border bg-popover p-1 text-popover-foreground shadow-lg"
          className={cn(
            'h-9 w-full rounded-[5px] border border-input bg-transparent text-sm shadow-xs',
            error && 'border-destructive',
          )}
        />
      </div>
      {error && <p className="text-destructive text-xs">{error}</p>}
    </div>
  )
}
