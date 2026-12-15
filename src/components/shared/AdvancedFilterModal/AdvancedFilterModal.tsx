import { Check, X } from 'lucide-react'
import {
  FORM_BUTTON_PRIMARY_CLASS,
  FORM_BUTTON_SECONDARY_CLASS,
  FORM_DIALOG_CONTENT_CLASS,
  FORM_DIALOG_TITLE_CLASS,
  FORM_FIELD_CLASS,
  FORM_SECTION_CLASS,
  FormModalLayout,
  FormSection,
} from '@/components/common'
import {
  Button,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogTitle,
  Input,
  Label,
  Select,
  Switch,
} from '@/components/ui'
import { cn } from '@/lib/utils'
import {
  countActiveAdvancedFilters,
  isActiveAdvancedFilterValue,
} from './utils'
import type {
  AdvancedFilterField,
  AdvancedFilterOption,
  AdvancedFilterScalar,
  AdvancedFilterSection,
  AdvancedFilterValue,
  AdvancedFilterValues,
  ActiveAdvancedFilter,
} from './types'

export interface AdvancedFilterModalProps {
  open: boolean
  onClose: () => void
  onApply: () => void
  onReset: () => void
  /** Draft values: nothing is sent to the table until `onApply`. */
  values: AdvancedFilterValues
  onChange: (key: string, value: AdvancedFilterValue) => void
  sections: AdvancedFilterSection[]
  title: string
  description?: string
  resetLabel: string
  applyLabel: string
  summaryTitle: string
  criteriaLabel: string
  allLabel: string
  fromLabel: string
  toLabel: string
  minLabel: string
  maxLabel: string
  /** Kept for backwards compatibility; the shared layout renders the close button. */
  closeLabel?: string
  /** Optional formatting for chips (e.g. currency). */
  formatValue?: (key: string, value: AdvancedFilterScalar) => string
  className?: string
}

function optionLabel(
  options: AdvancedFilterOption[],
  value: AdvancedFilterScalar,
): string {
  const match = options.find((option) => String(option.value) === String(value))
  return match?.label ?? String(value)
}

function displayValue(
  value: AdvancedFilterScalar | undefined,
  formatValue?: (key: string, value: AdvancedFilterScalar) => string,
  key = '',
): string {
  if (value === undefined || value === '') return '…'
  return formatValue ? formatValue(key, value) : String(value)
}

function buildActiveFilters(
  values: AdvancedFilterValues,
  sections: AdvancedFilterSection[],
  onChange: (key: string, value: AdvancedFilterValue) => void,
  formatValue?: (key: string, value: AdvancedFilterScalar) => string,
): ActiveAdvancedFilter[] {
  const chips: ActiveAdvancedFilter[] = []

  for (const section of sections) {
    for (const field of section.fields) {
      switch (field.type) {
        case 'multi-select': {
          const current = Array.isArray(values[field.key])
            ? (values[field.key] as AdvancedFilterScalar[])
            : []
          for (const value of current) {
            chips.push({
              id: `${field.key}:${String(value)}`,
              label: `${field.label} : ${optionLabel(field.options, value)}`,
              remove: () =>
                onChange(
                  field.key,
                  current.filter((item) => String(item) !== String(value)),
                ),
            })
          }
          break
        }
        case 'single-select':
        case 'select': {
          const value = values[field.key]
          if (value !== undefined && !Array.isArray(value) && isActiveAdvancedFilterValue(value)) {
            chips.push({
              id: field.key,
              label: `${field.label} : ${optionLabel(field.options, value)}`,
              remove: () => onChange(field.key, ''),
            })
          }
          break
        }
        case 'text': {
          const value = values[field.key]
          if (isActiveAdvancedFilterValue(value) && !Array.isArray(value)) {
            chips.push({
              id: field.key,
              label: `${field.label} : ${displayValue(value, formatValue, field.key)}`,
              remove: () => onChange(field.key, ''),
            })
          }
          break
        }
        case 'boolean': {
          if (values[field.key] === true) {
            chips.push({
              id: field.key,
              label: field.label,
              remove: () => onChange(field.key, false),
            })
          }
          break
        }
        case 'date-range':
        case 'number-range': {
          const from = values[field.fromKey]
          const to = values[field.toKey]
          const fromScalar = from !== undefined && !Array.isArray(from) ? from : undefined
          const toScalar = to !== undefined && !Array.isArray(to) ? to : undefined
          const hasFrom = isActiveAdvancedFilterValue(fromScalar)
          const hasTo = isActiveAdvancedFilterValue(toScalar)
          if (hasFrom || hasTo) {
            chips.push({
              id: field.key,
              label: `${field.label} : ${displayValue(fromScalar, formatValue, field.fromKey)} – ${displayValue(toScalar, formatValue, field.toKey)}`,
              remove: () => {
                onChange(field.fromKey, '')
                onChange(field.toKey, '')
              },
            })
          }
          break
        }
      }
    }
  }

  return chips
}

/* -------------------------------------------------------------------------- */
/*  Field controls                                                             */
/* -------------------------------------------------------------------------- */

interface FieldControlProps {
  field: AdvancedFilterField
  sectionKey: string
  values: AdvancedFilterValues
  onChange: (key: string, value: AdvancedFilterValue) => void
  labels: {
    all: string
    from: string
    to: string
    min: string
    max: string
  }
}

function FieldControl({ field, sectionKey, values, onChange, labels }: FieldControlProps) {
  const id = `advanced-filter-${sectionKey}-${field.key}`
  const wrapperClass = cn('min-w-0 space-y-2', field.fullWidth && 'sm:col-span-2')

  const fieldHeader = (htmlFor?: string) => (
    <div className="space-y-0.5">
      <Label htmlFor={htmlFor} className="text-sm font-medium text-foreground">
        {field.label}
      </Label>
      {field.description ? <p className="text-xs text-muted-foreground">{field.description}</p> : null}
    </div>
  )

  /* ----- single / multi select: compact checkable options ----- */
  if (field.type === 'multi-select' || field.type === 'single-select') {
    const multiple = field.type === 'multi-select'
    const current = multiple
      ? Array.isArray(values[field.key])
        ? (values[field.key] as AdvancedFilterScalar[])
        : []
      : values[field.key]
    const isSelected = (value: AdvancedFilterOption['value']) =>
      multiple
        ? (current as AdvancedFilterScalar[]).some((item) => String(item) === String(value))
        : isActiveAdvancedFilterValue(current) && String(current) === String(value)
    const toggle = (value: AdvancedFilterOption['value']) => {
      if (!multiple) {
        onChange(field.key, isSelected(value) ? '' : value)
        return
      }
      const items = current as AdvancedFilterScalar[]
      onChange(
        field.key,
        isSelected(value)
          ? items.filter((item) => String(item) !== String(value))
          : [...items, value],
      )
    }

    const columns =
      field.optionLayout === 'stack'
        ? 'grid-cols-1'
        : field.optionColumns === 3
          ? 'grid-cols-1 sm:grid-cols-3'
          : 'grid-cols-1 sm:grid-cols-2'

    return (
      <div className={wrapperClass} role={multiple ? 'group' : 'radiogroup'} aria-label={field.label}>
        {fieldHeader()}
        <div className={cn('grid gap-2', columns)}>
          {field.options.map((option) => {
            const selected = isSelected(option.value)
            return (
              <button
                key={String(option.value)}
                type="button"
                aria-pressed={selected}
                onClick={() => toggle(option.value)}
                className={cn(
                  'flex min-w-0 items-center justify-between gap-2 rounded-md border px-3 py-2 text-left text-sm transition-colors',
                  selected
                    ? 'border-primary bg-primary/10 font-medium text-primary'
                    : 'border-border bg-background text-foreground hover:bg-accent hover:text-accent-foreground',
                )}
              >
                <span className="truncate">{option.label}</span>
                {selected ? <Check className="size-4 shrink-0" aria-hidden="true" /> : null}
              </button>
            )
          })}
          {field.options.length === 0 ? (
            <p className="text-xs text-muted-foreground">{labels.all}</p>
          ) : null}
        </div>
      </div>
    )
  }

  /* ----- native select ----- */
  if (field.type === 'select') {
    const value = values[field.key]
    return (
      <div className={wrapperClass}>
        {fieldHeader(id)}
        <Select
          id={id}
          value={isActiveAdvancedFilterValue(value) && !Array.isArray(value) ? String(value) : ''}
          onChange={(event) => onChange(field.key, event.target.value)}
          className="w-full"
          selectClassName={FORM_FIELD_CLASS}
        >
          <option value="">{field.placeholder ?? labels.all}</option>
          {field.options.map((option) => (
            <option key={String(option.value)} value={String(option.value)}>
              {option.label}
            </option>
          ))}
        </Select>
      </div>
    )
  }

  /* ----- text ----- */
  if (field.type === 'text') {
    const value = values[field.key]
    return (
      <div className={wrapperClass}>
        {fieldHeader(id)}
        <Input
          id={id}
          type={field.inputType ?? 'text'}
          min={field.min}
          value={isActiveAdvancedFilterValue(value) && !Array.isArray(value) ? String(value) : ''}
          placeholder={field.placeholder}
          onChange={(event) => onChange(field.key, event.target.value)}
          className={cn(FORM_FIELD_CLASS, 'w-full')}
        />
      </div>
    )
  }

  /* ----- boolean ----- */
  if (field.type === 'boolean') {
    const checked = values[field.key] === true
    return (
      <div className={wrapperClass}>
        <div className="flex items-center justify-between gap-3 rounded-md border border-border bg-background px-3 py-2.5">
          <div className="min-w-0 space-y-0.5">
            <Label htmlFor={id} className="text-sm font-medium text-foreground">
              {field.label}
            </Label>
            {field.description ? <p className="text-xs text-muted-foreground">{field.description}</p> : null}
          </div>
          <Switch
            id={id}
            checked={checked}
            onCheckedChange={(next) => onChange(field.key, next)}
            className="shrink-0"
          />
        </div>
      </div>
    )
  }

  if (field.type !== 'date-range' && field.type !== 'number-range') return null

  /* ----- ranges ----- */
  const from = values[field.fromKey]
  const to = values[field.toKey]
  const isDate = field.type === 'date-range'
  const fromValue = isActiveAdvancedFilterValue(from) && !Array.isArray(from) ? String(from) : ''
  const toValue = isActiveAdvancedFilterValue(to) && !Array.isArray(to) ? String(to) : ''

  return (
    <div className={wrapperClass}>
      {fieldHeader()}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="min-w-0 space-y-1">
          <Label htmlFor={`${id}-from`} className="text-xs text-muted-foreground">
            {field.fromLabel ?? (isDate ? labels.from : labels.min)}
          </Label>
          <Input
            id={`${id}-from`}
            type={isDate ? 'date' : 'number'}
            min={isDate ? undefined : 0}
            value={fromValue}
            max={isDate && toValue ? toValue : undefined}
            placeholder={field.placeholderFrom}
            onChange={(event) => onChange(field.fromKey, event.target.value)}
            className={cn(FORM_FIELD_CLASS, 'w-full')}
          />
        </div>
        <div className="min-w-0 space-y-1">
          <Label htmlFor={`${id}-to`} className="text-xs text-muted-foreground">
            {field.toLabel ?? (isDate ? labels.to : labels.max)}
          </Label>
          <Input
            id={`${id}-to`}
            type={isDate ? 'date' : 'number'}
            min={isDate ? fromValue || undefined : 0}
            value={toValue}
            placeholder={field.placeholderTo}
            onChange={(event) => onChange(field.toKey, event.target.value)}
            className={cn(FORM_FIELD_CLASS, 'w-full')}
          />
        </div>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  Modal                                                                      */
/* -------------------------------------------------------------------------- */

export function AdvancedFilterModal({
  open,
  onClose,
  onApply,
  onReset,
  values,
  onChange,
  sections,
  title,
  description,
  resetLabel,
  applyLabel,
  summaryTitle,
  criteriaLabel,
  allLabel,
  fromLabel,
  toLabel,
  minLabel,
  maxLabel,
  formatValue,
  className,
}: AdvancedFilterModalProps) {
  const activeFilters = buildActiveFilters(values, sections, onChange, formatValue)
  const activeCount = countActiveAdvancedFilters(values, sections)

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
    >
      <DialogContent
        showCloseButton={false}
        className={cn(FORM_DIALOG_CONTENT_CLASS, 'sm:max-w-3xl', className)}
      >
        <FormModalLayout
          className="min-h-0"
          title={<DialogTitle className={FORM_DIALOG_TITLE_CLASS}>{title}</DialogTitle>}
          hint={description}
          onClose={onClose}
          footer={
            <DialogFooter className="flex-row items-center justify-between gap-3 sm:flex-row sm:justify-between">
              <Button
                type="button"
                variant="outline"
                onClick={onReset}
                className={FORM_BUTTON_SECONDARY_CLASS}
              >
                {resetLabel}
              </Button>
              <Button
                type="button"
                onClick={onApply}
                className={FORM_BUTTON_PRIMARY_CLASS}
              >
                {applyLabel}
                {activeCount > 0 ? (
                  <span className="ml-1 rounded-sm bg-white/20 px-1.5 py-0.5 text-xs font-semibold">
                    {activeCount}
                  </span>
                ) : null}
              </Button>
            </DialogFooter>
          }
        >
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {sections.map((section) => {
                const sectionCount = countActiveAdvancedFilters(values, [section])
                return (
                  <FormSection
                    key={section.key}
                    title={section.title}
                    icon={section.icon}
                    hint={
                      sectionCount > 0 ? `${sectionCount} ${criteriaLabel}` : section.description
                    }
                    className={cn(
                      FORM_SECTION_CLASS,
                      sections.length === 1 && 'lg:col-span-2',
                    )}
                    gridClassName={cn(
                      'gap-4',
                      section.columns === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2',
                    )}
                  >
                    {section.fields.map((field) => (
                      <FieldControl
                        key={field.key}
                        field={field}
                        sectionKey={section.key}
                        values={values}
                        onChange={onChange}
                        labels={{
                          all: allLabel,
                          from: fromLabel,
                          to: toLabel,
                          min: minLabel,
                          max: maxLabel,
                        }}
                      />
                    ))}
                  </FormSection>
                )
              })}
            </div>

            {activeFilters.length > 0 ? (
              <FormSection title={summaryTitle} className={FORM_SECTION_CLASS}>
                <div className="flex flex-wrap gap-2">
                  {activeFilters.map((chip) => (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={chip.remove}
                      className="inline-flex max-w-full items-center gap-1.5 rounded-sm border border-border bg-background px-2 py-1 text-xs font-medium text-foreground transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                    >
                      <span className="truncate">{chip.label}</span>
                      <X className="size-3 shrink-0" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </FormSection>
            ) : null}
          </div>
        </FormModalLayout>
      </DialogContent>
    </Dialog>
  )
}
