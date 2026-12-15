// Notifications bell: dynamic unread badge + preview panel.
//
// La cloche affiche le nombre de notifications non lues (requête partagée
// `useNotifications` : GET /clients/moi/notifications/). Au clic, un panneau
// liste les dernières notifications reçues : un clic sur une ligne mène vers
// la page notifications, avec actions « tout voir » et « tout marquer
// comme lu ».
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  CreditCard,
  Megaphone,
  MessageSquare,
  Wallet,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/components/ui/toast'
import { getClientNotificationsPath } from '@/navigation'
import { useMarkAllNotificationsRead, useNotifications } from '@/services/queries'
import { useClientSpace } from '@/hooks/useClientSpace'
import { useEnterpriseRole } from '@/hooks/useMenu'
import { ROUTE_PATHS } from '@/routes/routes'
import { formatDateTime } from '@/utils'
import { cn } from '@/lib/utils'

const NOTIFICATION_ICONS: Record<string, typeof Wallet> = {
  recharge: Wallet,
  card: CreditCard,
  anomaly: AlertTriangle,
  claim: MessageSquare,
  campaign: Megaphone,
}

const PREVIEW_COUNT = 6

function displayCount(count: number): string {
  return count > 99 ? '99+' : String(count)
}

export function NotificationsBell() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { toast } = useToast()
  const space = useClientSpace()
  const { role } = useEnterpriseRole()
  const { data: notifications, isLoading, isError, refetch } = useNotifications()
  const markAll = useMarkAllNotificationsRead()
  const [open, setOpen] = useState(false)

  const notificationsPath = space
    ? getClientNotificationsPath(space, role)
    : ROUTE_PATHS.client.root

  const unreadCount = notifications?.filter((n) => !n.read).length ?? 0
  // Le panneau ne liste que les notifications non lues, les plus récentes
  // d'abord ; les notifications lues n'y apparaissent plus.
  const recent = useMemo(
    () =>
      (notifications ?? [])
        .filter((n) => !n.read)
        .sort((a, b) => +new Date(b.date) - +new Date(a.date))
        .slice(0, PREVIEW_COUNT),
    [notifications],
  )

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open ])

  const goTo = (to: string) => {
    setOpen(false)
    navigate(to)
  }

  const handleMarkAll = async () => {
    try {
      const result = await markAll.mutateAsync()
      const marqueesLues = result?.marquees_lues
      if (marqueesLues === 1) {
        toast.success(t('notificationsPage.allReadOne'))
      } else if (marqueesLues && marqueesLues > 1) {
        toast.success(t('notificationsPage.allReadCount', { count: marqueesLues }))
      } else {
        toast.success(t('notificationsPage.allRead'))
      }
    } catch {
      toast.error(t('common.error'))
    }
  }

  return (
    <div className="relative">
      <Button
        variant="ghost"
        size="icon"
        aria-label={t('account.notifications')}
        aria-expanded={open}
        className="relative size-10 rounded-lg md:size-9"
        onClick={() => setOpen((value) => !value)}
      >
        <Bell className="size-4" aria-hidden="true" />
        {unreadCount > 0 && (
          <Badge className="absolute -top-0.5 -right-0.5 h-4 min-w-4 border-background px-1 text-[10px] leading-none font-semibold">
            {displayCount(unreadCount)}
          </Badge>
        )}
      </Button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="bg-card absolute right-0 z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border shadow-lg">
            <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
              <p className="text-sm font-semibold">
                {t('account.notifications')}
                {unreadCount > 0 && (
                  <span className="text-muted-foreground ml-1.5 font-normal">
                    ({displayCount(unreadCount)})
                  </span>
                )}
              </p>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 gap-1 px-2 text-xs"
                disabled={unreadCount === 0 || markAll.isPending}
                onClick={() => void handleMarkAll()}
              >
                <CheckCheck className="size-3.5" aria-hidden="true" />
                {t('notificationsPage.markAll')}
              </Button>
            </div>

            <div className="max-h-80 overflow-y-auto p-1.5">
              {isLoading ? (
                <div className="space-y-2 p-1.5">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} className="h-14 w-full rounded-lg" />
                  ))}
                </div>
              ) : isError ? (
                <div className="space-y-2 p-3 text-center">
                  <p className="text-muted-foreground text-sm">{t('common.loadError')}</p>
                  <Button variant="outline" size="sm" onClick={() => void refetch()}>
                    {t('common.retry')}
                  </Button>
                </div>
              ) : recent.length === 0 ? (
                <p className="text-muted-foreground p-4 text-center text-sm">
                  {t('notificationsPage.emptyUnread')}
                </p>
              ) : (
                recent.map((notif) => {
                  const Icon = NOTIFICATION_ICONS[notif.type] ?? Bell
                  return (
                    <button
                      key={notif.id}
                      type="button"
                      onClick={() => goTo(notificationsPath)}
                      className="hover:bg-accent flex w-full items-start gap-3 rounded-lg px-2.5 py-2 text-left transition-colors"
                    >
                      <span className="bg-brand/10 text-brand flex size-8 shrink-0 items-center justify-center rounded-lg">
                        <Icon className="size-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5">
                          <span className="truncate text-sm font-medium">{notif.title}</span>
                          {!notif.read && (
                            <span
                              className="bg-primary size-1.5 shrink-0 rounded-full"
                              aria-label={t('notificationsPage.unread')}
                            />
                          )}
                        </span>
                        <span className="text-muted-foreground mt-0.5 line-clamp-1 block text-xs">
                          {notif.message}
                        </span>
                        <span className="text-muted-foreground mt-0.5 block text-[11px]">
                          {formatDateTime(notif.date)}
                        </span>
                      </span>
                    </button>
                  )
                })
              )}
            </div>

            <div className="border-t p-1.5">
              <button
                type="button"
                onClick={() => goTo(notificationsPath)}
                className={cn(
                  'hover:bg-accent hover:text-foreground w-full rounded-lg px-3 py-2 text-center text-sm font-medium transition-colors',
                )}
              >
                {t('dashboard.viewAll')}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
