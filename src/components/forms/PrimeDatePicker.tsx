// PrimeReact v10 calendar field, styled like the design system inputs
// (radius 5px, same borders/focus/error states).
//
// Value contract is unchanged: ISO `yyyy-mm-dd` strings (or `null`), exactly
// what the native `type="date"` inputs produced before. Display uses the same
// ISO format to stay unambiguous. French month/day names come from a `fr`
// locale registered with `addLocale` (Monday first).
import { CalendarDays } from 'lucide-react'
import { addLocale } from 'primereact/api'
import { Calendar } from 'primereact/calendar'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { usePrimeDatePickerBelow } from './usePrimeDatePickerBelow'

addLocale('fr', {
  firstDayOfWeek: 1,
  dayNames: ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'],
  dayNamesShort: ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'],
  dayNamesMin: ['D', 'L', 'M', 'M', 'J', 'V', 'S'],
  monthNames: [
    'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
    'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre',
  ],
  monthNamesShort: [
    'janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin',
    'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.',
  ],
  today: "Aujourd'hui",
  clear: 'Effacer',
  weekHeader: 'Sem',
  dateFormat: 'yy-mm-dd',
})

function toDate(iso: string | null): Date | null {
  if (!iso) return null
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim())
  if (!match) return null
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  return Number.isNaN(date.getTime()) ? null : date
}

function toISO(value: unknown): string | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const month = String(value.getMonth() + 1).padStart(2, '0')
    const day = String(value.getDate()).padStart(2, '0')
    return `${value.getFullYear()}-${month}-${day}`
  }
  if (typeof value === 'string') {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim())
    return match ? match[0] : null
  }
  return null
}

interface PrimeDatePickerFieldProps {
  id: string
  label: string
  required?: boolean
  error?: string
  value: string | null
  onValueChange: (iso: string | null) => void
  wrapperClassName?: string
  disabled?: boolean
  /** Earliest selectable day (ISO date, `yyyy-mm-dd`). */
  minDate?: string | null
  /** Latest selectable day (ISO date, `yyyy-mm-dd`). */
  maxDate?: string | null
  /**
   * Where the calendar panel is mounted. The default (`body`) is safe in both
   * the custom `Modal` and the Radix `Dialog`: the panel opts back into
   * pointer events, and `DialogContent` ignores clicks inside it.
   */
  appendTo?: 'self' | HTMLElement
}

export function PrimeDatePickerField({
  id,
  label,
  required,
  error,
  value,
  onValueChange,
  wrapperClassName,
  disabled,
  minDate,
  maxDate,
  appendTo = document.body,
}: PrimeDatePickerFieldProps) {
  const { onShow, onHide } = usePrimeDatePickerBelow(id)

  return (
    <div className={cn('space-y-1.5', wrapperClassName)}>
      <Label htmlFor={id}>
        {label}
        {required && <span className="text-destructive">*</span>}
      </Label>
      <Calendar
        inputId={id}
        value={toDate(value)}
        onChange={(event) => onValueChange(toISO(event.value))}
        dateFormat="yy-mm-dd"
        locale="fr"
        placeholder="aaaa-mm-jj"
        showIcon
        icon={<CalendarDays className="size-4" aria-hidden="true" />}
        appendTo={appendTo}
        disabled={disabled}
        invalid={Boolean(error)}
        minDate={toDate(minDate ?? null) ?? undefined}
        maxDate={toDate(maxDate ?? null) ?? undefined}
        baseZIndex={1300}
        onShow={onShow}
        onHide={onHide}
        panelClassName="pointer-events-auto rounded-md border bg-popover text-popover-foreground shadow-lg"
        className="flex w-full gap-2"
        inputClassName={cn(
          'h-9 min-w-0 flex-1 rounded-[5px] border border-input bg-transparent px-3 text-sm shadow-xs',
          error && 'border-destructive',
        )}
      />
      {error && <p className="text-destructive text-xs">{error}</p>}
    </div>
  )
}
