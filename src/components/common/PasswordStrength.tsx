// Password strength indicator.
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'

function computeScore(password: string): number {
  if (!password) return 0
  let score = 0
  if (password.length >= 8) score += 1
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1
  if (/\d/.test(password)) score += 1
  if (/[^A-Za-z0-9]/.test(password)) score += 1
  return score
}

const LABELS = ['tresFaible', 'faible', 'moyen', 'fort', 'excellent'] as const

export function PasswordStrength({ password }: { password: string }) {
  const { t } = useTranslation()
  const score = computeScore(password)

  return (
    <div className="space-y-1">
      <div className="flex gap-1">
        {Array.from({ length: 4 }).map((_, index) => (
          <span
            key={index}
            className={cn(
              'h-1.5 flex-1 rounded-full',
              index < score ? 'bg-primary' : 'bg-muted',
            )}
          />
        ))}
      </div>
      {password && (
        <p className="text-muted-foreground text-xs">
          {t(`auth.strength.${LABELS[score]}`)}
        </p>
      )}
    </div>
  )
}
