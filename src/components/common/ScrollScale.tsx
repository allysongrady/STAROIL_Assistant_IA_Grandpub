// Wrapper that pins a block briefly and zooms it in as the user scrolls.
// See `useScrollScale` for the scroll handling and reduced-motion behaviour.
import type { ReactNode } from 'react'
import { useScrollScale } from '@/hooks/useScrollScale'
import { cn } from '@/lib/utils'

interface ScrollScaleProps {
  children: ReactNode
  className?: string
  from?: number
  to?: number
}

export function ScrollScale({ children, className, from, to }: ScrollScaleProps) {
  const ref = useScrollScale<HTMLDivElement>({ from, to })

  return (
    <div ref={ref} className={cn('scroll-scale-track', className)}>
      <div className="scroll-scale-sticky">
        <div className="scroll-scale-content">{children}</div>
      </div>
    </div>
  )
}
