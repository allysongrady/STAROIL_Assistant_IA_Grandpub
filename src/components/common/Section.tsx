// Page section container and heading helpers for content pages.
import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/utils'

function Section({ className, ...props }: ComponentProps<'section'>) {
  return (
    <section
      className={cn('mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8', className)}
      {...props}
    />
  )
}

interface SectionHeaderProps {
  eyebrow?: string
  title: string
  description?: string
  centered?: boolean
}

function SectionHeader({ eyebrow, title, description, centered }: SectionHeaderProps) {
  return (
    <div className={cn('mb-10 max-w-2xl', centered && 'mx-auto text-center')}>
      {eyebrow && (
        <p className="text-brand mb-2 text-sm font-semibold uppercase tracking-wider">
          {eyebrow}
        </p>
      )}
      <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2>
      {description && (
        <p className="text-muted-foreground mt-3 text-base">{description}</p>
      )}
    </div>
  )
}

function FeatureCard({
  icon,
  title,
  description,
  className,
}: {
  icon: ReactNode
  title: string
  description: string
  className?: string
}) {
  return (
    <div
      className={cn(
        'bg-card flex flex-col gap-3 rounded-xl border p-6 shadow-sm',
        className,
      )}
    >
      <span className="bg-brand/10 text-brand flex size-11 items-center justify-center rounded-lg">
        {icon}
      </span>
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="text-muted-foreground text-sm">{description}</p>
    </div>
  )
}

export { FeatureCard, Section, SectionHeader }
