// Centralized API access of the sub-user management (entreprise client admin).
//
// Only the user-provided endpoints are used here:
//  1. `GET /api/v1/authentication/groups/` (list of all groups, id+name only)
//  2. `GET /api/v1/clients/utilisateurs/` (list)
//  3. `POST /api/v1/clients/utilisateurs/` (create, password required)
//  4. `PATCH /api/v1/clients/utilisateurs/{id}/` (edit, incl. group change)
//  5. `POST /api/v1/clients/utilisateurs/{id}/activate/`
//  6. `POST /api/v1/clients/utilisateurs/{id}/deactivate/`
//  7. `DELETE /api/v1/clients/utilisateurs/{id}/`
//
// Deliberately NOT used here: change-password, `/authentication/user-groups/`,
// `/authentication/users/{id}/groups/`.
import { apiClient } from '@/lib'
import { isClientRoleGroup } from '@/lib/clientRoles'
import type {
  ClientUser,
  ClientUserCreatePayload,
  ClientUserGroup,
  ClientUsersListParams,
  ClientUserUpdatePayload,
  PaginatedResponse,
} from '../types'

function normalizeList<T>(data: T[] | PaginatedResponse<T>): T[] {
  return Array.isArray(data) ? data : (data.results ?? [])
}

/** Normalizes the API's polymorphic client relation to the id used by the UI. */
function normalizeClientUser(user: ClientUser): ClientUser {
  const raw = user as unknown as Record<string, unknown>
  const clientValue = raw.client ?? raw.client_id
  const clientRecord =
    clientValue !== null && typeof clientValue === 'object'
      ? (clientValue as Record<string, unknown>)
      : null
  const clientId =
    typeof clientValue === 'string' || typeof clientValue === 'number'
      ? String(clientValue)
      : clientRecord?.id != null
        ? String(clientRecord.id)
        : null
  const clientDisplay =
    (typeof raw.client_display === 'string' && raw.client_display) ||
    (typeof clientRecord?.raison_sociale === 'string' && clientRecord.raison_sociale) ||
    (typeof clientRecord?.name === 'string' && clientRecord.name) ||
    null

  return {
    ...user,
    client: clientId,
    client_display: clientDisplay,
  }
}

/**
 * Assignable functional groups. The raw response contains EVERY group
 * (internal STAR OIL ones included) and never the permissions, so it is
 * filtered on the allow-list from `@/lib/clientRoles`.
 */
export async function listAssignableGroups(): Promise<ClientUserGroup[]> {
  const { data } = await apiClient.get<ClientUserGroup[] | PaginatedResponse<ClientUserGroup>>(
    '/authentication/groups/',
    { params: { no_pagination: true, fields: 'id,name' } },
  )

  return normalizeList(data).filter((group) => isClientRoleGroup(group.name))
}

/**
 * Full group catalog, WITHOUT the assignable allow-list. Used to display a
 * fixed role (e.g. the driver one) that the admin never assigns manually.
 */
export async function listGroupCatalog(): Promise<ClientUserGroup[]> {
  const { data } = await apiClient.get<ClientUserGroup[] | PaginatedResponse<ClientUserGroup>>(
    '/authentication/groups/',
    { params: { no_pagination: true, fields: 'id,name' } },
  )

  return normalizeList(data)
}

/**
 * Users of the account. The endpoint has no `client` filter, so the caller
 * scopes the result to the connected client. Accepts both a bare array
 * (`no_pagination`) and the default paginated envelope.
 */
export async function listClientUsers(
  params: ClientUsersListParams = {},
): Promise<ClientUser[]> {
  const { data } = await apiClient.get<ClientUser[] | PaginatedResponse<ClientUser>>(
    '/clients/utilisateurs/',
    { params: { no_pagination: true, ...params } },
  )

  return normalizeList(data).map(normalizeClientUser)
}

/** Detail of one user. */
export async function getClientUser(id: string): Promise<ClientUser> {
  const { data } = await apiClient.get<ClientUser>(`/clients/utilisateurs/${id}/`)
  return normalizeClientUser(data)
}

/**
 * Creates a sub-user with an initial password supplied by the admin.
 */
export async function createClientUser(
  payload: ClientUserCreatePayload,
): Promise<ClientUser> {
  const { data } = await apiClient.post<ClientUser>('/clients/utilisateurs/', payload)
  return normalizeClientUser(data)
}

/** Edits a user (identity fields, status, single group change). */
export async function updateClientUser(
  id: string,
  payload: ClientUserUpdatePayload,
): Promise<ClientUser> {
  const { data } = await apiClient.patch<ClientUser>(`/clients/utilisateurs/${id}/`, payload)
  return normalizeClientUser(data)
}

/** Activates an inactive account. No request body is sent. */
export async function activateClientUser(id: string): Promise<void> {
  await apiClient.post(`/clients/utilisateurs/${id}/activate/`)
}

/** Deactivates an active account. No request body is sent. */
export async function deactivateClientUser(id: string): Promise<void> {
  await apiClient.post(`/clients/utilisateurs/${id}/deactivate/`)
}

/** Permanently deletes a user. */
export async function deleteClientUser(id: string): Promise<void> {
  await apiClient.delete(`/clients/utilisateurs/${id}/`)
}
