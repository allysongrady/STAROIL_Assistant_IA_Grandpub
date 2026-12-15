// Menu of the connected user, filtered by account type and functional role.
//
// Single consumer of the centralized `MENU` config: `[]` when there is no
// session (or no usable type), otherwise the entries whose `allowedTypes`
// include the effective type, further restricted by the user's functional role
// (their Django group id, resolved by `filterMenu`). The account admin (no
// functional group) stays unrestricted; back-office roles fall back to the
// management (`entreprise`) menu via an explicit role check — an unknown
// non-staff type never defaults to any space.
import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/lib'
import {
  buildGroupIdsByRole,
  resolveClientRole,
  type ClientRole,
} from '@/lib/clientRoles'
import { MENU, filterMenu, type MenuItem } from '@/navigation/menuConfig'
import { useAuthStore } from '@/store'

interface ApiGroup {
  id: number
  name: string
}

interface PaginatedGroups {
  results: ApiGroup[]
}

function normalizeList(data: ApiGroup[] | PaginatedGroups): ApiGroup[] {
  return Array.isArray(data) ? data : data.results ?? []
}

async function loadClientRoleGroups(): Promise<Partial<Record<ClientRole, number>>> {
  const { data } = await apiClient.get<ApiGroup[] | PaginatedGroups>(
    '/authentication/groups/',
    { params: { no_pagination: true, fields: 'id,name' } },
  )
  return buildGroupIdsByRole(normalizeList(data))
}

const clientRoleGroupsKey = ['client-role-groups'] as const

const BACK_OFFICE_ROLES = ['STAFF', 'SUPERUSER']

/** Resolve the enterprise sub-user role from the live group catalogue. */
export function useEnterpriseRole() {
  const user = useAuthStore((state) => state.user)
  const hasAssignedGroups =
    user?.type === 'entreprise' && Boolean(user.groupIds?.length)
  const roleGroupsQuery = useQuery({
    queryKey: clientRoleGroupsKey,
    queryFn: loadClientRoleGroups,
    enabled: user?.type === 'entreprise' && hasAssignedGroups,
    staleTime: 10 * 60_000,
  })

  const role = useMemo(
    () => resolveClientRole(user, roleGroupsQuery.data),
    [user, roleGroupsQuery.data],
  )

  return {
    role,
    groupIdsByRole: roleGroupsQuery.data,
    hasAssignedGroups,
    isLoading: hasAssignedGroups && roleGroupsQuery.isPending,
    isError: hasAssignedGroups && roleGroupsQuery.isError,
  }
}

export function useMenu(): MenuItem[] {
  const user = useAuthStore((state) => state.user)
  const {
    groupIdsByRole,
    hasAssignedGroups,
    isLoading,
    isError,
  } = useEnterpriseRole()

  return useMemo(() => {
    if (!user) return []

    const type =
      user.type ??
      (user.roles?.some((role) => BACK_OFFICE_ROLES.includes(role))
        ? ('entreprise' as const)
        : null)

    if (!type) return []

    if (
      type === 'entreprise' &&
      hasAssignedGroups &&
      (isLoading || isError)
    ) {
      return []
    }

    return filterMenu(MENU, type, user, groupIdsByRole)
  }, [user, hasAssignedGroups, isLoading, isError, groupIdsByRole])
}
