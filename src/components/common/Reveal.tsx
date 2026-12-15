// Reveal wrapper: fades/slides children in when they enter the viewport.
// Used on the landing page to smooth the hero -> second block transition.
import type { CSSProperties, ReactNode } from 'react'
import { useReveal } from '@/hooks/useReveal'
import { cn } from '@/lib/utils'

interface RevealProps {
  children: ReactNode
  className?: string
  delay?: number
  variant?: 'up' | 'fade' | 'left' | 'scale' | 'blur' | 'zoom'
  as?: 'div' | 'li' | 'article' | 'section'
  id?: string
}

const VARIANT_CLASSES: Record<NonNullable<RevealProps['variant']>, string> = {
  up: 'reveal-up',
  fade: 'reveal-fade',
  left: 'reveal-left',
  scale: 'reveal-scale',
  blur: 'reveal-blur',
  zoom: 'reveal-zoom',
}

export function Reveal({ children, className, delay = 0, variant = 'up', as = 'div', id }: RevealProps) {
  const { ref, visible } = useReveal<HTMLElement>()
  const style = { '--reveal-delay': `${delay}ms` } as CSSProperties
  const classes = cn('reveal', VARIANT_CLASSES[variant], visible && 'reveal-visible', className)

  if (as === 'article') {
    return (
      <article ref={ref as never} id={id} style={style} className={classes}>
        {children}
      </article>
    )
  }
  if (as === 'section') {
    return (
      <section ref={ref as never} id={id} style={style} className={classes}>
        {children}
      </section>
    )
  }
  if (as === 'li') {
    return (
      <li ref={ref as never} id={id} style={style} className={classes}>
        {children}
      </li>
    )
  }
  return (
    <div ref={ref as never} id={id} style={style} className={classes}>
      {children}
    </div>
  )
}
