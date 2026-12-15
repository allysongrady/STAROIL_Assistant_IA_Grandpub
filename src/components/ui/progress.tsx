// Progress bar.
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

interface ProgressProps extends ComponentProps<'div'> {
  value?: number
  max?: number
}

function Progress({ value = 0, max = 100, className, ...props }: ProgressProps) {
  const percent = Math.min(100, Math.max(0, (value / max) * 100))

  return (
    <div
      data-slot="progress"
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      className={cn('bg-muted relative h-2 w-full overflow-hidden rounded-full', className)}
      {...props}
    >
      <div
        className="h-full rounded-full bg-[var(--progress-indicator-color,var(--primary))] transition-all"
        style={{ width: `${percent}%` }}
      />
    </div>
  )
}

export { Progress }
