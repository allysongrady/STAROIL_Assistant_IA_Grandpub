// Form field wrapper: label + icon + input + inline error message.
import type { LucideIcon } from 'lucide-react'
import type { ChangeEvent, ComponentProps } from 'react'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

export { PrimeSelectField as SelectField } from './PrimeSelect'
export type { PrimeSelectOption as SelectOption } from './PrimeSelect'

interface RightAction {
  icon: LucideIcon
  onClick: () => void
}

interface InputFieldProps extends Omit<ComponentProps<'input'>, 'id'> {
  id: string
  label: string
  required?: boolean
  error?: string
  icon?: LucideIcon
  iconPosition?: 'left' | 'right'
  rightAction?: RightAction
  wrapperClassName?: string
  preventClipboard?: boolean
}

function InputField({
  id,
  label,
  required,
  error,
  icon: Icon,
  iconPosition = 'left',
  rightAction,
  wrapperClassName,
  preventClipboard = false,
  className,
  ...props
}: InputFieldProps) {
  return (
    <div className={cn('space-y-1.5', wrapperClassName)}>
      <Label htmlFor={id}>
        {label}
        {required && <span className="text-destructive">*</span>}
      </Label>
      <div className="relative">
        {Icon && iconPosition === 'left' && (
          <Icon
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
            aria-hidden="true"
          />
        )}
        <Input
          id={id}
          aria-invalid={Boolean(error)}
          className={cn(
            Icon && (iconPosition === 'left' || rightAction ? 'pl-9' : 'pr-9'),
            rightAction && 'pr-10',
            className,
          )}
          {...props}
          onPaste={preventClipboard ? (event) => event.preventDefault() : props.onPaste}
          onCopy={preventClipboard ? (event) => event.preventDefault() : props.onCopy}
          onCut={preventClipboard ? (event) => event.preventDefault() : props.onCut}
          onDrop={preventClipboard ? (event) => event.preventDefault() : props.onDrop}
        />
        {Icon && iconPosition === 'right' && !rightAction && (
          <Icon
            className="text-muted-foreground pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2"
            aria-hidden="true"
          />
        )}
        {rightAction && (
          <button
            type="button"
            onClick={rightAction.onClick}
            aria-label="Afficher/Masquer le mot de passe"
            className="absolute top-1/2 right-3 -translate-y-1/2 size-4 text-muted-foreground hover:text-foreground transition-colors"
          >
            <rightAction.icon className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>
      {error && <p className="text-destructive text-xs">{error}</p>}
    </div>
  )
}

interface CheckboxFieldProps {
  id: string
  label: string
  error?: string
  checked: boolean
  disabled?: boolean
  wrapperClassName?: string
  onCheckedChange?: (checked: boolean) => void
  onChange?: (event: ChangeEvent<HTMLInputElement>) => void
}

function CheckboxField({
  id,
  label,
  error,
  checked,
  disabled,
  wrapperClassName,
  onCheckedChange,
  onChange,
}: CheckboxFieldProps) {
  return (
    <div className={cn('space-y-1.5', wrapperClassName)}>
      <div className="flex items-center gap-2">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          className="accent-primary size-4 rounded border-border"
          onChange={(event) => {
            onChange?.(event)
            onCheckedChange?.(event.target.checked)
          }}
        />
        <Label htmlFor={id} className="cursor-pointer">
          {label}
        </Label>
      </div>
      {error && <p className="text-destructive text-xs">{error}</p>}
    </div>
  )
}

interface TextareaFieldProps extends Omit<ComponentProps<'textarea'>, 'id'> {
  id: string
  label: string
  required?: boolean
  error?: string
  wrapperClassName?: string
}

function TextareaField({
  id,
  label,
  required,
  error,
  wrapperClassName,
  className,
  ...props
}: TextareaFieldProps) {
  return (
    <div className={cn('space-y-1.5', wrapperClassName)}>
      <Label htmlFor={id}>
        {label}
        {required && <span className="text-destructive">*</span>}
      </Label>
      <Textarea id={id} aria-invalid={Boolean(error)} className={className} {...props} />
      {error && <p className="text-destructive text-xs">{error}</p>}
    </div>
  )
}

export { CheckboxField, InputField, TextareaField }
export { PhoneField } from './PhoneField'
export { PrimeDatePickerField } from './PrimeDatePicker'
export { PrimeSelectField } from './PrimeSelect'
export type { PrimeSelectOption } from './PrimeSelect'
export type {
  CheckboxFieldProps,
  InputFieldProps,
  TextareaFieldProps,
}
