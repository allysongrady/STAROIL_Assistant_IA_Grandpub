// Services notifications du client connecté.
//
// Endpoints (scopés au client connecté, token d'authentification) :
//   GET  /clients/moi/notifications/?non_lues=true   liste (filtre « non lues »)
//   POST /clients/moi/notifications/tout-marquer-lu/ tout marquer comme lu
//
// Contrat backend vérifié (swagger apps.mediabox.bi:11157) :
//   - `non_lues=true` restreint aux notifications sans date de lecture ;
//   - chaque notification expose `est_lu` (booléen) et `date_lecture` ;
//   - le texte est porté par `sujet` / `contenu`, la date par `date_envoi`.
//
// `apiClient` préfixe déjà avec /api/v1 (voir config/env), d'où les chemins
// relatifs ci-dessous. Il n'existe pas d'endpoint unitaire « marquer comme
// lue » : l'ouverture d'une notification reste une lecture locale.
import { apiClient } from '@/lib'
import type { AppNotification } from '@/types'

// Forme brute renvoyée par le backend (DRF) — tolérante : les noms exacts
// sont normalisés dans `toAppNotification`.
interface RawNotification {
  id: string | number
  type?: string | null
  type_notification?: string | null
  type_notification_code?: string | null
  categorie?: string | null
  statuts_notification_code?: string | number | null
  sujet?: string | null
  titre?: string | null
  title?: string | null
  contenu?: string | null
  message?: string | null
  date_envoi?: string | null
  created_at?: string | null
  date?: string | null
  date_creation?: string | null
  date_lecture?: string | null
  est_lu?: boolean | null
  lu?: boolean | null
  read?: boolean | null
  is_read?: boolean | null
}

function toAppNotification(raw: RawNotification): AppNotification {
  // `est_lu` est la source de vérité ; `date_lecture` sert de repli quand le
  // booléen n'est pas fourni (les deux décrivent le même état côté backend).
  const read = raw.est_lu ?? raw.lu ?? raw.read ?? raw.is_read ?? raw.date_lecture != null

  return {
    id: String(raw.id),
    // `type_notification_code` est le champ réel du schéma backend (readOnly) ;
    // `type` / `type_notification` / `categorie` restent en repli tolérant.
    type: raw.type_notification_code ?? raw.type ?? raw.type_notification ?? raw.categorie ?? 'info',
    statusCode:
      raw.statuts_notification_code == null ? undefined : String(raw.statuts_notification_code),
    title: raw.sujet ?? raw.titre ?? raw.title ?? '',
    message: raw.contenu ?? raw.message ?? '',
    date:
      raw.date_envoi ??
      raw.created_at ??
      raw.date ??
      raw.date_creation ??
      new Date().toISOString(),
    read,
  }
}

export interface NotificationStatusRef {
  code: string
  description?: string
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : {}
}

function normalizeNotificationStatuses(data: unknown): NotificationStatusRef[] {
  const rawData = asRecord(data)
  const source = Array.isArray(data)
    ? data
    : Array.isArray(rawData.results)
      ? rawData.results
      : Array.isArray(rawData.data)
        ? rawData.data
        : null

  if (!source) {
    throw new Error('Réponse invalide du référentiel des statuts de notification')
  }

  return source.map((value) => {
    const raw = asRecord(value)
    const code = typeof raw.code === 'string' ? raw.code.trim() : ''
    if (!code) {
      throw new Error('Code manquant dans le référentiel des statuts de notification')
    }

    const description =
      typeof raw.description === 'string'
        ? raw.description
        : typeof raw.libelle === 'string'
          ? raw.libelle
          : undefined

    return { code, description }
  })
}

export async function listNotificationStatuses(): Promise<NotificationStatusRef[]> {
  const { data } = await apiClient.get<unknown>('/core/statuts-notification/', {
    params: { page_size: 200 },
  })
  return normalizeNotificationStatuses(data)
}

type RawNotificationList = RawNotification[] | { results?: RawNotification[] }

function unwrapList(data: RawNotificationList): RawNotification[] {
  return Array.isArray(data) ? data : (data.results ?? [])
}

export interface NotificationListFilters {
  /** `true` → `?non_lues=true` (notifications sans date de lecture). */
  non_lues?: boolean
}

export async function listMyNotifications(
  filters: NotificationListFilters = {},
): Promise<AppNotification[]> {
  const params: Record<string, string | boolean> = { no_pagination: true }
  // Paramètre backend officiel : `non_lues=true` ⇒ `date_lecture IS NULL`.
  // Absent quand le filtre est désactivé : la liste renvoie tout.
  if (filters.non_lues === true) {
    params.non_lues = true
  }
  const { data } = await apiClient.get<RawNotificationList>('/clients/moi/notifications/', {
    params,
  })
  return unwrapList(data).map(toAppNotification)
}

export async function markAllMyNotificationsRead(): Promise<{ marquees_lues?: number } | null> {
  const { data } = await apiClient.post<{ marquees_lues?: number }>('/clients/moi/notifications/tout-marquer-lu/')
  return data ?? null
}
