import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cx } from './utils'

const TONES = {
  neutral: 'bg-gray-100 text-gray-600 dark:bg-muted dark:text-foreground',
  success: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  danger: 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300',
  warning: 'bg-orange-50 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300',
  info: 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300',
} as const

export type ReusableTableTone = keyof typeof TONES

/** Pastille de statut : <StatusBadge tone="success" icon={CheckCircle2}>Implémenté</StatusBadge> */
export function StatusBadge({
  tone = 'neutral',
  icon: Icon,
  children,
}: {
  tone?: ReusableTableTone
  icon?: LucideIcon
  children: ReactNode
}) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 rounded-sm px-2 py-1 text-xs font-medium',
        TONES[tone],
      )}
    >
      {Icon && <Icon className="h-3 w-3" />}
      {children}
    </span>
  )
}

/** Badge neutre gris (ex. « Âmbito »). */
export function TagBadge({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-sm bg-gray-100 px-2 py-1 text-xs font-medium text-gray-700 dark:bg-muted dark:text-foreground">
      {children}
    </span>
  )
}

const hue = (value = '') =>
  [...value].reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) % 360, 0)

/** Avatar + nom. Sans `src`, génère un dégradé stable à partir du nom. */
export function UserCell({ name, src }: { name: string; src?: string }) {
  const h = hue(name)

  return (
    <div className="flex min-w-0 items-center gap-2">
      {src ? (
        <img src={src} alt="" className="h-6 w-6 shrink-0 rounded-full object-cover" />
      ) : (
        <span
          aria-hidden
          className="h-6 w-6 shrink-0 rounded-full"
          style={{
            background: `linear-gradient(135deg, hsl(${h} 85% 55%), hsl(${(h + 60) % 360} 90% 60%))`,
          }}
        />
      )}
      <span className="truncate">{name}</span>
    </div>
  )
}
