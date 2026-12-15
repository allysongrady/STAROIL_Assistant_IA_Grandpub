// Dashboard hero header card: period total + 2x2 status blocks + pump visual.
// Layout is driven by container queries (card width, not viewport):
// card >= 720px -> 2 columns (info + image), below -> 1 column, image first.
// No truncated values: labels wrap (balance) and values wrap cleanly.
import { Bell, CalendarDays, MessageSquareWarning, ShieldCheck } from 'lucide-react'
import { useThemeStore } from '@/store'
import pompeDarkMode from '@/assets/images/pompe_dark_mode.png'
import pompeWhiteMode from '@/assets/images/pompe_white_mode.png'
import { cn } from '@/lib/utils'

export interface DashboardHeroCardProps {
  appName: string
  total: string
  rangeCaption: string
  todayLabel: string
  todayValue: string
  statusLabel: string
  accountActive: boolean
  accountActiveValue: string
  accountInactiveValue: string
  alertsLabel: string
  alertsValue: string
  alertsHighlighted: boolean
  claimsLabel: string
  claimsValue: string
  claimsHighlighted: boolean
}

function StatusBlock({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-[104px] flex-col justify-between gap-2 rounded-2xl border border-white/15 bg-white/[0.08] p-4 transition-colors duration-200">
      <dt className="flex items-start gap-2 text-[11px] font-semibold uppercase tracking-[0.04em] text-white/70 [overflow-wrap:anywhere] text-balance">
        <span className="mt-0.5 shrink-0" aria-hidden="true">
          {icon}
        </span>
        <span>{label}</span>
      </dt>
      <dd className="text-base font-semibold tabular-nums text-white">{children}</dd>
    </div>
  )
}

export function DashboardHeroCard({
  appName,
  total,
  rangeCaption,
  todayLabel,
  todayValue,
  statusLabel,
  accountActive,
  accountActiveValue,
  accountInactiveValue,
  alertsLabel,
  alertsValue,
  alertsHighlighted,
  claimsLabel,
  claimsValue,
  claimsHighlighted,
}: DashboardHeroCardProps) {
  const theme = useThemeStore((s) => s.theme)

  return (
    <div className="@container relative grid w-full gap-3 overflow-hidden rounded-2xl bg-[#5b1a92] p-[clamp(14px,1.6vw,24px)] dark:bg-[#241536]">
      <svg className="absolute inset-0 h-full w-full" aria-hidden="true">
        <defs>
          <pattern id="heroGrid" width="28" height="28" patternUnits="userSpaceOnUse">
            <path
              d="M28 0H0v28"
              fill="none"
              stroke="rgba(255,255,255,0.07)"
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#heroGrid)" />
      </svg>
      <div className="relative z-10 grid min-w-0 content-center gap-4 @min-[720px]:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] @min-[720px]:items-center">
        <div className="grid min-w-0 content-start gap-4">
          <div className="rounded-2xl border border-white/15 bg-white/[0.08] p-4 transition-colors duration-200 sm:p-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white/90">
              {appName}
            </span>
            <p className="mt-2 text-[clamp(1.75rem,2vw,2.5rem)] font-bold tabular-nums leading-tight tracking-tight text-white">
              {total}
            </p>
            <p className="mt-1 text-xs text-white/70">{rangeCaption}</p>
          </div>
          <dl className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-3 sm:gap-4">
            <StatusBlock icon={<CalendarDays className="size-4" />} label={todayLabel}>
              {todayValue}
            </StatusBlock>
            <StatusBlock icon={<ShieldCheck className="size-4" />} label={statusLabel}>
              <span className="flex items-center gap-2">
                
                {accountActive ? accountActiveValue : accountInactiveValue}
              </span>
            </StatusBlock>
            <StatusBlock icon={<Bell className="size-4" />} label={alertsLabel}>
              <span className="flex items-center gap-2">
                {alertsHighlighted && (
                  <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-secondary" />
                )}
                <span className={cn(alertsHighlighted && 'font-extrabold')}>{alertsValue}</span>
              </span>
            </StatusBlock>
            <StatusBlock icon={<MessageSquareWarning className="size-4" />} label={claimsLabel}>
              <span className="flex items-center gap-2">
                
                <span className={cn(claimsHighlighted && 'font-extrabold')}>{claimsValue}</span>
              </span>
            </StatusBlock>
          </dl>
        </div>
        <div className="relative order-first min-h-[200px] @min-[720px]:order-none @min-[720px]:h-[clamp(260px,26vw,460px)] @min-[720px]:min-h-0">
          <img
            src={theme === 'dark' ? pompeDarkMode : pompeWhiteMode}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 z-20 h-full w-full rounded-2xl object-contain drop-shadow-2xl"
          />
        </div>
      </div>
    </div>
  )
}
