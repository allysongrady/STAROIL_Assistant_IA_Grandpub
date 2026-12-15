// Native select styled to match the design system.
//
// `className` targets the wrapper (width, height, radius of the control) while
// `selectClassName` targets the native element. Toolbars can therefore align a
// select with their other controls (e.g. `h-11`) without the inner <select>
// keeping a hard-coded height and overflowing its wrapper.
import type { ComponentProps } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

interface SelectProps extends ComponentProps<'select'> {
  /** Extra classes for the native <select> element. */
  selectClassName?: string
}

function Select({ className, selectClassName, children, ...props }: SelectProps) {
  return (
    <div className={cn('relative', className)}>
      <select
        data-slot="select"
        className={cn(
          'border-input focus-visible:border-ring focus-visible:ring-ring/50 h-12 w-full cursor-pointer appearance-none rounded-md border bg-transparent px-3.5 text-sm shadow-xs outline-none focus-visible:ring-[3px] disabled:pointer-events-none disabled:opacity-50',
          selectClassName,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        className="text-muted-foreground pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2"
        aria-hidden="true"
      />
    </div>
  )
}

export { Select }
