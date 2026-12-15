// Notifications du client connecté — page unique pour tous les espaces.
//
// Données : GET /clients/moi/notifications/ + POST …/tout-marquer-lu/ (voir
// `services/notifications`). Il n'existe pas d'endpoint unitaire : ouvrir une
// notification affiche son détail sans appel serveur. Favoris, archivage et
// suppression sont donc des états locaux à la page, comme les onglets.
//
// Différences entreprise / particulier : aucune sur les données. La page est
// donc écrite une seule fois ; le détail s'ouvre en modale depuis la liste.
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  AlertTriangle,
  Bell,
  Bookmark,
  CheckCheck,
  CreditCard,
  Download,
  Loader2,
  Megaphone,
  MessageSquare,
  Star,
  Trash2,
  Wallet,
} from 'lucide-react'
import { ReusableTable, type ReusableTableColumn, exportRowsToFile } from '@/components/shared'
import { DetailModal, PageHeader } from '@/components/common'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useToast } from '@/components/ui/toast'
import {
  useMarkAllNotificationsRead,
  useNotificationStatuses,
  useNotifications,
} from '@/services/queries'
import type { AppNotification, NotificationType } from '@/types'
import { formatDateTime } from '@/utils'
import { cn } from '@/lib/utils'
import { NotificationDetailPage } from './NotificationDetailPage'

const NOTIFICATION_ICONS: Record<string, typeof Wallet> = {
  recharge: Wallet,
  card: CreditCard,
  anomaly: AlertTriangle,
  claim: MessageSquare,
  campaign: Megaphone,
}

type NotificationTab = 'all' | 'archive' | 'favorite'

type DisplayNotification = AppNotification & {
  favorite: boolean
  archived: boolean
}

export function NotificationsPage() {
  const { t, i18n } = useTranslation()
  const { toast } = useToast()
  const [tab, setTab] = useState<NotificationTab>('all')
  const [typeFilter, setTypeFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [onlyUnread, setOnlyUnread] = useState(false)
  const { data: notifications, isLoading, isError, error, refetch } = useNotifications({
    // Filtre backend officiel : `?non_lues=true` (date_lecture IS NULL) quand
    // « Non lues uniquement » est actif ; absent sinon (toutes les notifications).
    // La queryKey inclut les filtres : chaque bascule recharge la liste.
    non_lues: onlyUnread ? true : undefined,
  })
  const {
    data: notificationStatuses,
    isLoading: areStatusesLoading,
    isError: areStatusesError,
    error: statusesError,
    refetch: refetchStatuses,
  } = useNotificationStatuses()
  const markAll = useMarkAllNotificationsRead()
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(() => new Set())
  const [archivedIds, setArchivedIds] = useState<Set<string>>(() => new Set())
  const [deletedIds, setDeletedIds] = useState<Set<string>>(() => new Set())
  const [detailId, setDetailId] = useState<string | null>(null)
  const [isExporting, setIsExporting] = useState(false)

  const isFrench = i18n.language.startsWith('fr')
  // Clés absentes des fichiers de traduction : on reste dans le module page.
  const tr = (key: string, fr: string, en: string) =>
    t(key, { defaultValue: isFrench ? fr : en })
  const typeLabel = (type: string) =>
    t(`notificationsPage.types.${type as NotificationType}`, {
      defaultValue: 'Information',
    })

  // Les données restent celles de l'API ; les états locaux viennent se greffer
  // dessus et survivent à un rechargement (invalidation après « tout marquer lu »).
  const items = useMemo<DisplayNotification[]>(
    () =>
      (notifications ?? [])
        .filter((notification) => !deletedIds.has(notification.id))
        .map((notification) => ({
          ...notification,
          favorite: favoriteIds.has(notification.id),
          archived: archivedIds.has(notification.id),
        })),
    [notifications, deletedIds, favoriteIds, archivedIds],
  )

  const counts = useMemo(
    () => ({
      all: items.length,
      archive: items.filter((notification) => notification.archived).length,
      favorite: items.filter((notification) => notification.favorite).length,
    }),
    [items],
  )

  const availableTypes = useMemo(
    () => Array.from(new Set(items.map((notification) => notification.type))).sort(),
    [items],
  )

  const availableStatuses = useMemo(
    () =>
      (notificationStatuses ?? []).map((status) => ({
        value: status.code,
        label: status.description || status.code,
      })),
    [notificationStatuses],
  )

  const unreadCount = items.filter((notification) => !notification.read).length

  const visible = useMemo(() => {
    return items.filter((notification) => {
      if (tab === 'archive' && !notification.archived) return false
      if (tab === 'favorite' && !notification.favorite) return false
      if (typeFilter !== 'all' && notification.type !== typeFilter) return false
      if (statusFilter !== 'all' && notification.statusCode !== statusFilter) return false
      // « Non lues uniquement » est appliqué côté backend (non_lues=true) :
      // pas de filtre local ici.
      return true
    })
  }, [items, tab, typeFilter, statusFilter])

  // Données exportables : mêmes filtres que l'affichage (onglet, type, statut, recherche).
  // « Non lues uniquement » est appliqué côté backend (non_lues=true).
  const exportableRows = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return visible
    return visible.filter(
      (notification) =>
        notification.title.toLowerCase().includes(query) ||
        notification.message.toLowerCase().includes(query),
    )
  }, [visible, search])

  // Colonnes d'export Excel (mêmes libellés que l'affichage).
  const exportColumnsDef = [
    {
      label: t('common.type', { defaultValue: 'Type' }),
      value: (notification: DisplayNotification) => typeLabel(notification.type),
    },
    {
      label: t('common.title', { defaultValue: isFrench ? 'Titre' : 'Title' }),
      value: (notification: DisplayNotification) => notification.title,
    },
    {
      label: t('common.message', { defaultValue: 'Message' }),
      value: (notification: DisplayNotification) => notification.message,
    },
    {
      label: t('common.status'),
      value: (notification: DisplayNotification) =>
        notification.read ? t('notificationsPage.read') : t('notificationsPage.unread'),
    },
    {
      label: t('common.createdAt'),
      value: (notification: DisplayNotification) =>
        formatDateTime(notification.date),
    },
  ]

  const tabLabels: Record<NotificationTab, string> = {
    all: t('notificationsPage.all'),
    archive: tr('notificationsPage.archive', 'Archives', 'Archive'),
    favorite: tr('notificationsPage.favorite', 'Favoris', 'Favorites'),
  }

  const emptyMessage =
    tab === 'archive'
      ? tr(
          'notificationsPage.emptyArchive',
          'Aucune notification archivée pour le moment. Archivez une notification pour la retrouver ici.',
          'No archived notifications yet. Archive a notification to find it here.',
        )
      : tab === 'favorite'
        ? tr(
            'notificationsPage.emptyFavorite',
            'Aucune notification favorite pour le moment. Ajoutez une notification aux favoris pour la retrouver ici.',
            'No favorite notifications yet. Add a notification to favorites to find it here.',
          )
        : tr(
            'notificationsPage.emptyHint',
            'Aucune notification pour le moment. Vos alertes apparaîtront ici.',
            'No notifications yet. Your alerts will appear here.',
          )

  const toggleFlag = (id: string, key: 'favorite' | 'archived') => {
    const setter = key === 'favorite' ? setFavoriteIds : setArchivedIds
    setter((previous) => {
      const next = new Set(previous)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handleMarkAll = async () => {
    try {
      await markAll.mutateAsync()
      toast.success(t('notificationsPage.allRead'))
    } catch {
      toast.error(t('common.error'))
    }
  }

  const handleExportExcel = async () => {
    if (isExporting) return
    setIsExporting(true)
    try {
      const date = new Date().toISOString().slice(0, 10)
      const filename = `notifications_${date}`
      await exportRowsToFile({
        rows: exportableRows,
        columns: exportColumnsDef,
        filename,
        format: 'xlsx',
      })
      toast.success(t('common.exportExcelSuccess', { defaultValue: 'Export Excel généré' }))
    } catch {
      toast.error(t('common.error'))
    } finally {
      setIsExporting(false)
    }
  }

  const openNotification = (id: string) => {
    setDetailId(id)
  }

  const columns: ReusableTableColumn<DisplayNotification>[] = [
    {
      key: 'type',
      header: t('common.type', { defaultValue: 'Type' }),
      render: (notification) => {
        const Icon = NOTIFICATION_ICONS[notification.type] ?? Bell
        return (
          <span className="flex items-center gap-2">
            <span className="bg-brand/10 text-brand flex size-8 shrink-0 items-center justify-center rounded-lg">
              <Icon className="size-4" aria-hidden="true" />
            </span>
            <Badge variant="secondary">{typeLabel(notification.type)}</Badge>
          </span>
        )
      },
    },
    {
      key: 'title',
      header: t('common.title', { defaultValue: isFrench ? 'Titre' : 'Title' }),
      render: (notification) => (
        <span className="flex min-w-0 items-center gap-2">
          {!notification.read && (
            <span
              className="bg-primary size-2 shrink-0 rounded-full"
              aria-label={t('notificationsPage.unread')}
            />
          )}
          <span
            className={cn(
              'truncate font-medium',
              notification.read && 'text-muted-foreground',
            )}
          >
            {notification.title}
          </span>
          {notification.favorite && (
            <Star className="fill-primary text-primary size-3.5 shrink-0" aria-hidden="true" />
          )}
          {notification.archived && (
            <Bookmark className="fill-primary text-primary size-3.5 shrink-0" aria-hidden="true" />
          )}
        </span>
      ),
    },
    {
      key: 'message',
      header: t('common.message', { defaultValue: 'Message' }),
      className: 'max-w-md whitespace-normal',
      render: (notification) => (
        <span className="text-muted-foreground line-clamp-2 text-sm">{notification.message}</span>
      ),
    },
    {
      key: 'date',
      header: t('common.createdAt'),
      className: 'text-right text-xs whitespace-nowrap tabular-nums text-muted-foreground',
      render: (notification) => formatDateTime(notification.date),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('account.notifications')}
        subtitle={t('notificationsPage.subtitle')}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => void handleMarkAll()}
            disabled={unreadCount === 0 || markAll.isPending}
          >
            <CheckCheck className="size-4" aria-hidden="true" />
            {t('notificationsPage.markAll')}
          </Button>
        }
      />

      <Tabs
        defaultValue="all"
        value={tab}
        onValueChange={(value) => setTab(value as NotificationTab)}
        className="space-y-4"
      >
        <TabsList>
          {(Object.keys(tabLabels) as NotificationTab[]).map((value) => (
            <TabsTrigger key={value} value={value} count={counts[value]}>
              {tabLabels[value]}
            </TabsTrigger>
          ))}
        </TabsList>

        <ReusableTable
          key={`${onlyUnread}-${typeFilter}-${statusFilter}`}
          // Remonté à chaque changement du filtre « Non lues uniquement » pour
          // repartir de la page 1 sur le nouveau jeu de données serveur.
          columns={columns}
          data={visible}
          rowKey="id"
          searchKeys={['title', 'message']}
          // Recherche contrôlée par la page : elle survit au remontage du
          // tableau lors du changement de filtre « Non lues uniquement » et
          // reste combinable avec ce filtre serveur.
          searchValue={search}
          onSearchChange={setSearch}
          selectable={false}
          loading={isLoading}
          error={
            isError
              ? (error ?? true)
              : areStatusesError
                ? (statusesError ?? true)
                : undefined
          }
          errorTitle={t('common.loadError')}
          errorMessage={
            areStatusesError && !isError
              ? tr(
                  'notificationsPage.statusesLoadError',
                  'Les statuts des notifications n’ont pas pu être chargés. Veuillez réessayer.',
                  'Notification statuses could not be loaded. Please try again.',
                )
              : tr(
                  'notificationsPage.loadErrorHint',
                  'Vos notifications n’ont pas pu être chargées. Veuillez réessayer dans un instant.',
                  'Your notifications could not be loaded. Please try again in a moment.',
                )
          }
          onRetry={() => {
            void refetch()
            void refetchStatuses()
          }}
          emptyMessage={emptyMessage}
          onRowClick={(notification) => openNotification(notification.id)}
          selectFilters={[
            {
              key: 'type',
              label: t('common.type', { defaultValue: 'Type' }),
              value: typeFilter,
              allLabel: tabLabels.all,
              options: availableTypes.map((type) => ({
                value: type,
                label: typeLabel(type),
              })),
              onChange: setTypeFilter,
            },
            {
              key: 'status',
              label: t('common.status', { defaultValue: 'Statut' }),
              value: statusFilter,
              allLabel: tr('notificationsPage.allStatuses', 'Tous les statuts', 'All statuses'),
              options: availableStatuses,
              onChange: setStatusFilter,
            },
          ]}
          toolbarActions={
            <>
              {areStatusesLoading && (
                <Loader2 className="text-muted-foreground size-4 animate-spin" aria-label={tr(
                  'notificationsPage.loadingStatuses',
                  'Chargement des statuts',
                  'Loading statuses',
                )} />
              )}
              <label className="text-muted-foreground flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={onlyUnread}
                  onChange={(event) => setOnlyUnread(event.target.checked)}
                  className="accent-primary size-4 cursor-pointer"
                />
                {t('notificationsPage.onlyUnread')}
              </label>
              <button
                type="button"
                onClick={() => void handleExportExcel()}
                disabled={isExporting || exportableRows.length === 0}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-red-600 px-3 text-sm font-medium text-white shadow-sm transition-colors hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-300 disabled:pointer-events-none disabled:opacity-40"
              >
                {isExporting ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Download className="h-4 w-4" aria-hidden="true" />
                )}
                {t('common.export', { defaultValue: 'Exporter' })}
              </button>
            </>
          }
          rowActions={(notification) => [
            {
              label: notification.favorite
                ? tr('notificationsPage.removeFavorite', 'Retirer des favoris', 'Remove from favorites')
                : tr('notificationsPage.addFavorite', 'Ajouter aux favoris', 'Add to favorites'),
              icon: Star,
              onClick: () => toggleFlag(notification.id, 'favorite'),
            },
            {
              label: notification.archived
                ? tr('notificationsPage.unarchive', 'Désarchiver', 'Unarchive')
                : tr('notificationsPage.archive', 'Archiver', 'Archive'),
              icon: Bookmark,
              onClick: () => toggleFlag(notification.id, 'archived'),
            },
            {
              label: t('common.delete'),
              icon: Trash2,
              destructive: true,
              onClick: () =>
                setDeletedIds((previous) => {
                  const next = new Set(previous)
                  next.add(notification.id)
                  return next
                }),
            },
          ]}
        />
      </Tabs>

      <DetailModal
        open={detailId !== null}
        onClose={() => setDetailId(null)}
        title={t('account.notifications')}
      >
        {detailId !== null ? (
          <NotificationDetailPage id={detailId} embedded />
        ) : null}
      </DetailModal>
    </div>
  )
}
