// React Query hooks of the sub-user management (entreprise client admin).
//
// Every mutation refreshes the list; detail caches are refreshed alongside.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  activateClientUser,
  createClientUser,
  deactivateClientUser,
  deleteClientUser,
  getClientUser,
  listAssignableGroups,
  listClientUsers,
  listGroupCatalog,
  updateClientUser,
} from '../services/clientUsersService'
import type {
  ClientUser,
  ClientUserCreatePayload,
  ClientUsersListParams,
  ClientUserUpdatePayload,
} from '../types'

export const clientUsersKeys = {
  all: ['client-users'] as const,
  list: () => [...clientUsersKeys.all, 'list'] as const,
  detail: (id: string) => [...clientUsersKeys.all, 'detail', id] as const,
  groups: ['client-user-groups'] as const,
  groupCatalog: ['client-user-groups', 'catalog'] as const,
}

/** Full user list of the account (scoped to the client by the caller). */
export function useClientUsers(params: ClientUsersListParams = {}) {
  return useQuery({
    queryKey: clientUsersKeys.list(),
    queryFn: () => listClientUsers(params),
  })
}

/** One user by id. */
export function useClientUser(id: string) {
  return useQuery({
    queryKey: clientUsersKeys.detail(id),
    queryFn: () => getClientUser(id),
    enabled: Boolean(id),
  })
}

/** Assignable functional groups ("Gestionnaire de flotte", "Directeur finance"). */
export function useAssignableGroups() {
  return useQuery({
    queryKey: clientUsersKeys.groups,
    queryFn: listAssignableGroups,
    // Group catalog barely changes; don't refetch it on every visit.
    staleTime: 10 * 60_000,
  })
}

/** Every group returned by the API, without the assignable allow-list. */
export function useGroupCatalog() {
  return useQuery({
    queryKey: clientUsersKeys.groupCatalog,
    queryFn: listGroupCatalog,
    staleTime: 10 * 60_000,
  })
}

function useRefreshClientUsers() {
  const client = useQueryClient()
  return async (id?: string) => {
    await Promise.all([
      client.invalidateQueries({ queryKey: clientUsersKeys.list() }),
      ...(id ? [client.invalidateQueries({ queryKey: clientUsersKeys.detail(id) })] : []),
    ])
  }
}

/** Creates a sub-user (backend-assigned password). */
export function useCreateClientUser() {
  const refresh = useRefreshClientUsers()
  return useMutation({
    mutationFn: (payload: ClientUserCreatePayload) => createClientUser(payload),
    onSuccess: () => refresh(),
  })
}

/** Edits a user, including its single group change. */
export function useUpdateClientUser() {
  const refresh = useRefreshClientUsers()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ClientUserUpdatePayload }) =>
      updateClientUser(id, payload),
    onSuccess: (updated: ClientUser) => refresh(updated.id),
  })
}

/** Activates an inactive account. */
export function useActivateClientUser() {
  const refresh = useRefreshClientUsers()
  return useMutation({
    mutationFn: (id: string) => activateClientUser(id),
    onSuccess: (_, id) => refresh(id),
  })
}

/** Deactivates an active account. */
export function useDeactivateClientUser() {
  const refresh = useRefreshClientUsers()
  return useMutation({
    mutationFn: (id: string) => deactivateClientUser(id),
    onSuccess: (_, id) => refresh(id),
  })
}

/** Permanently deletes a user. */
export function useDeleteClientUser() {
  const client = useQueryClient()
  const refresh = useRefreshClientUsers()
  return useMutation({
    mutationFn: (id: string) => deleteClientUser(id),
    onSuccess: (_, id) => {
      // Remove the deleted user from every cached list immediately. The
      // subsequent refetch keeps the cache aligned with the server response.
      client.setQueriesData<ClientUser[]>(
        { queryKey: clientUsersKeys.list() },
        (users) => users?.filter((user) => user.id !== id),
      )
      refresh(id)
    },
  })
}
