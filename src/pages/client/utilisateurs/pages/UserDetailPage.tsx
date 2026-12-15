// Detail of one sub-user of the connected entreprise client.
import { useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowLeft } from 'lucide-react'
import { EmptyState, PageHeader } from '@/components/common'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useClientPaths } from '@/hooks'
import { ROUTE_PATHS } from '@/routes/routes'
import { getClientRoleLabel, isClientAdminGroup } from '@/lib/clientRoles'
import { useAuthStore } from '@/store'
import { formatDate } from '@/utils'
import { useConducteurList } from '@/pages/client/flotte/drivers/hooks'
import { useAssignableGroups, useClientUser, useGroupCatalog } from '../hooks/useClientUsers'

interface UserDetailPageProps {
  /** Identifiant fourni par une modale ; la route reste la source par défaut. */
  id?: string
  /** Masque l'en-tête de page et le retour (rendu embarqué dans une modale). */
  embedded?: boolean
}

export function UserDetailPage({ id: idProp, embedded = false }: UserDetailPageProps = {}) {
  const { id: routeId } = useParams<{ id: string }>()
  const id = idProp ?? routeId ?? ''
  const navigate = useNavigate()
  const { t } = useTranslation()
  const clientId = useAuthStore((state) => state.user?.clientId ?? null)
  const { data: user, isLoading, isError } = useClientUser(id)
  const { data: groups = [], isLoading: isGroupsLoading } = useAssignableGroups()
  const { data: groupCatalog = [] } = useGroupCatalog()
  const { data: conducteursData, isLoading: isConducteursLoading } = useConducteurList({ no_pagination: true })

  const listPath = useClientPaths().autorisations ?? ROUTE_PATHS.client.entreprise.autorisations

  const groupNameById = useMemo(
    () => new Map(groups.map((group) => [group.id, group.name] as const)),
    [groups],
  )

  const roleName = user
    ? (user.groups.map((groupId) => groupNameById.get(groupId)).find(Boolean) ?? null)
    : null
  const roleLabel = roleName ? getClientRoleLabel(roleName) : null
  const adminGroupIds = new Set(
    groupCatalog.filter((group) => isClientAdminGroup(group.name)).map((group) => group.id),
  )

  // Interim client scoping, same rule as the list: staff accounts (no linked
  // client) legitimately see every user.
  const outOfScope = user && clientId !== null && user.client !== clientId
  const conducteur = user
    ? (conducteursData?.results ?? []).find(
        (item) => item.email?.trim().toLowerCase() === user.email.trim().toLowerCase(),
      )
    : undefined

  if (isLoading || isGroupsLoading || isConducteursLoading) {
    return (
      <div className="space-y-4 p-3">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    )
  }

  if (isError || !user || outOfScope) {
    return (
      <div className="space-y-4 p-3">
        {embedded ? null : <PageHeader title={t('users.detailTitle')} />}
        <EmptyState
          title={t('common.noResults')}
          action={
            embedded ? undefined : (
              <Button onClick={() => navigate(listPath)}>
                <ArrowLeft className="size-4" aria-hidden="true" />
                {t('users.backToList')}
              </Button>
            )
          }
        />
      </div>
    )
  }

  const fields: [string, string][] = [
    ['users.nom', conducteur ? [conducteur.prenom, conducteur.nom].filter(Boolean).join(' ') : `${user.first_name} ${user.last_name}`],
    ['users.email', conducteur?.email || user.email],
    ['users.telephone', conducteur ? conducteur.telephone || '—' : user.telephone || '—'],
    ['users.role', roleLabel ?? (user.groups.some((groupId) => adminGroupIds.has(groupId)) ? t('users.admin') : t('users.noRole'))],
    ['users.clientDisplay', user.client_display || '—'],
    ['users.createdAt', formatDate(conducteur?.created_at ?? user.created_at)],
    ...(conducteur
      ? [
          ['supports.vehicule', conducteur.vehicule_display || '—'] as [string, string],
          ['conducteurs.permis', conducteur.numero_permis || '—'] as [string, string],
        ]
      : []),
  ]

  return (
    <div className="space-y-4 p-3">
      {embedded ? null : (
        <PageHeader
          title={`${user.first_name} ${user.last_name}`}
          subtitle={t('users.detailTitle')}
          actions={
            <Button variant="outline" onClick={() => navigate(listPath)}>
              <ArrowLeft className="size-4" aria-hidden="true" />
              {t('users.backToList')}
            </Button>
          }
        />
      )}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t('users.detailTitle')}</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {fields.map(([label, value]) => (
            <div key={label} className="space-y-1">
              <p className="text-muted-foreground text-xs">{t(label)}</p>
              <p className="text-sm font-medium">{value}</p>
            </div>
          ))}
          <div className="space-y-1">
            <p className="text-muted-foreground text-xs">{t('common.status')}</p>
            {user.is_active ? (
              <Badge>{t('common.active')}</Badge>
            ) : (
              <Badge variant="secondary">{t('common.inactive')}</Badge>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
