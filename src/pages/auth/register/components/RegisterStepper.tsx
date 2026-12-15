// Horizontal step indicator: full labels on desktop, counter + bar on mobile.
import { useTranslation } from 'react-i18next'
import { Check } from 'lucide-react'

import { cn } from '@/lib/utils'

import type { RegisterStep } from '../constants'

interface RegisterStepperProps {
  steps: RegisterStep[]
  currentIndex: number
}

export function RegisterStepper({ steps, currentIndex }: RegisterStepperProps) {
  const { t } = useTranslation()
  const currentStep = steps[currentIndex]

  return (
    <>
      <div className="sm:hidden">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-sm font-semibold">{t(currentStep.labelKey)}</p>
          <p className="text-muted-foreground shrink-0 text-xs tabular-nums">
            {t('register.stepCounter', { current: currentIndex + 1, total: steps.length })}
          </p>
        </div>
        <div className="mt-2 flex gap-1.5">
          {steps.map((step, index) => (
            <span
              key={step.id}
              className={cn(
                'h-1.5 flex-1 rounded-full transition-colors',
                index <= currentIndex ? 'bg-brand' : 'bg-muted',
              )}
            />
          ))}
        </div>
      </div>

      <ol className="hidden sm:flex sm:items-center">
        {steps.map((step, index) => {
          const isDone = index < currentIndex
          const isActive = index === currentIndex
          return (
            <li
              key={step.id}
              className="flex min-w-0 flex-1 items-center gap-2 last:flex-none"
              aria-current={isActive ? 'step' : undefined}
            >
              <span
                className={cn(
                  'flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors',
                  isActive && 'bg-brand text-brand-foreground',
                  isDone && 'bg-brand/15 text-brand',
                  !isActive && !isDone && 'bg-muted text-muted-foreground',
                )}
              >
                {isDone ? <Check className="size-4" aria-hidden="true" /> : index + 1}
              </span>
              <span
                className={cn(
                  'truncate text-sm',
                  isActive ? 'text-foreground font-bold' : 'text-muted-foreground',
                )}
              >
                {t(step.labelKey)}
              </span>
              {index < steps.length - 1 && (
                <span
                  aria-hidden="true"
                  className={cn(
                    'mx-1 h-px flex-1 transition-colors',
                    index < currentIndex ? 'bg-brand' : 'bg-border',
                  )}
                />
              )}
            </li>
          )
        })}
      </ol>
    </>
  )
}
