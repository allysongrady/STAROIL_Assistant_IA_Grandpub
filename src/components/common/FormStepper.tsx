import { Check, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface StepperStep {
  id: string
  label: string
  icon: LucideIcon
}

interface StepperProps {
  steps: StepperStep[]
  /** Étape courante, en base 1. */
  current: number
  /** Libellé d'accessibilité de la liste d'étapes. */
  label: string
  className?: string
  /**
   * Couleur des étapes terminées. `success` (vert) reste le défaut historique ;
   * `primary` permet un rendu monochrome (violet) dans les formulaires qui
   * n'utilisent qu'une seule couleur d'accent.
   */
  completedTone?: 'success' | 'primary'
}

const TILE = 'size-10' // 2.5rem : les calculs du filet ci-dessous en dépendent.

/**
 * Indicateur d'étapes : une tuile carrée par étape (coche si terminée, icône
 * pleine si active, grisée à venir), libellé dessous et filet entre les
 * tuiles. Purement présentationnel : la navigation reste dans le formulaire.
 */
export function FormStepper({
  steps,
  current,
  label,
  className,
  completedTone = 'success',
}: StepperProps) {
  const completedTile =
    completedTone === 'primary'
      ? 'bg-primary text-primary-foreground'
      : 'bg-emerald-500 text-white'
  const completedLine =
    completedTone === 'primary' ? 'bg-primary' : 'bg-emerald-500'

  return (
    <ol aria-label={label} className={cn('mx-auto flex w-full max-w-md items-start', className)}>
      {steps.map((step, index) => {
        const number = index + 1
        const done = number < current
        const active = number === current
        const Icon = step.icon
        const isLast = index === steps.length - 1

        return (
          <li
            key={step.id}
            aria-current={active ? 'step' : undefined}
            className="relative flex flex-1 flex-col items-center gap-2 text-center"
          >
            {!isLast && (
              <span
                aria-hidden="true"
                // Du bord de cette tuile au bord de la suivante, centré en hauteur.
                className={cn(
                  'absolute top-[19px] left-[calc(50%+1.5rem)] h-0.5 w-[calc(100%-3rem)] rounded-[1px] transition-colors duration-300',
                  done ? completedLine : 'bg-border',
                )}
              />
            )}
            <span
              className={cn(
                TILE,
                'relative flex items-center justify-center rounded-lg transition-colors duration-300',
                done && completedTile,
                active && 'bg-primary text-primary-foreground shadow-sm',
                !done && !active && 'bg-muted text-muted-foreground',
              )}
            >
              {done ? (
                <Check className="size-5" strokeWidth={3} aria-hidden="true" />
              ) : (
                <Icon className="size-5" aria-hidden="true" />
              )}
            </span>
            <span
              className={cn(
                'text-xs font-medium',
                active ? 'text-foreground' : 'text-muted-foreground',
              )}
            >
              {step.label}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
