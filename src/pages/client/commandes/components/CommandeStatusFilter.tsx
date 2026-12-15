import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import { COMMANDE_STATUT_LABEL_KEYS, COMMANDE_STATUT_ORDER } from '../constants'
import type { CommandeStatut } from '../types'

export type CommandeStatusFilterValue = 'all' | CommandeStatut

interface CommandeStatusFilterProps {
  value: CommandeStatusFilterValue
  onChange: (value: CommandeStatusFilterValue) => void
  className?: string
}

export function CommandeStatusFilter({ value, onChange, className }: CommandeStatusFilterProps) {
  const { t } = useTranslation()
  const options: CommandeStatusFilterValue[] = ['all', ...COMMANDE_STATUT_ORDER]

  return (
    <div
      role="tablist"
      aria-label={t('commandesClient.filters.statutLabel')}
      className={cn('flex flex-wrap items-center gap-1.5', className)}
    >
      {options.map((option) => {
        const active = option === value
        return (
          <button
            key={option}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(option)}
            className={cn(
              'focus-visible:ring-ring/50 h-8 rounded-full border px-3 text-sm font-medium transition-colors focus-visible:ring-[3px] focus-visible:outline-none',
              active
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border text-muted-foreground hover:bg-accent hover:text-accent-foreground',
            )}
          >
            {option === 'all'
              ? t('commandesClient.filters.all')
              : t(COMMANDE_STATUT_LABEL_KEYS[option])}
          </button>
        )
      })}
    </div>
  )
}
