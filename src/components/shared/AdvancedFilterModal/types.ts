import type { LucideIcon } from 'lucide-react'

export type AdvancedFilterScalar = string | number | boolean
export type AdvancedFilterValue = AdvancedFilterScalar | AdvancedFilterScalar[]

/** Values controlled by the page. The keys are the backend filter parameter names. */
export interface AdvancedFilterValues {
  [key: string]: AdvancedFilterValue | undefined
}

export interface AdvancedFilterOption {
  label: string
  value: string | number
}

interface FieldBase {
  /** Key holding the value in `AdvancedFilterValues`. */
  key: string
  label: string
  description?: string
  icon?: LucideIcon
  /** Occupy both columns of a section grid. */
  fullWidth?: boolean
}

export interface AdvancedFilterChoiceField extends FieldBase {
  type: 'single-select' | 'multi-select'
  options: AdvancedFilterOption[]
  optionLayout?: 'grid' | 'stack'
  optionColumns?: 1 | 2 | 3
}

export interface AdvancedFilterSelectField extends FieldBase {
  type: 'select'
  options: AdvancedFilterOption[]
  placeholder?: string
}

export interface AdvancedFilterTextField extends FieldBase {
  type: 'text'
  placeholder?: string
  inputType?: 'text' | 'number'
  min?: number
}

export interface AdvancedFilterRangeField extends FieldBase {
  type: 'date-range' | 'number-range'
  fromKey: string
  toKey: string
  fromLabel?: string
  toLabel?: string
  placeholderFrom?: string
  placeholderTo?: string
}

export interface AdvancedFilterBooleanField extends FieldBase {
  type: 'boolean'
}

export type AdvancedFilterField =
  | AdvancedFilterChoiceField
  | AdvancedFilterSelectField
  | AdvancedFilterTextField
  | AdvancedFilterRangeField
  | AdvancedFilterBooleanField

export interface AdvancedFilterSection {
  key: string
  title: string
  description?: string
  icon?: LucideIcon
  fields: AdvancedFilterField[]
  columns?: 1 | 2
}

export interface ActiveAdvancedFilter {
  id: string
  label: string
  remove: () => void
}
