// Single source of truth for the functional roles (Django groups) of a
// client-entreprise account.
//
// A client entreprise has an admin (the main account) plus sub-users, and each
// sub-user carries exactly ONE functional group. The backend identifies that
// group by its **id**, returned by `/authentication/users/me/` in `groups`
// (the `groups_display` field carries the display names). The catalogue comes
// from `GET /authentication/groups/`. Never hard-code database ids here:
// they differ between environments.
export const CLIENT_ROLE_GROUP_NAMES = {
  fleetManager: 'Gestionnaire de flotte',
  financeDirector: 'Directeur financier',
  conductor: 'conducteur',
} as const
export const CLIENT_ADMIN_GROUP_NAME = 'client entreprise'

export const CLIENT_ROLE_LABELS: Record<ClientRole, string> = {
  fleetManager: 'Gestionnaire de flotte',
  financeDirector: 'Directeur financier',
  conductor: 'Conducteur',
}

/** User-facing order requested for the role tabs and selectors. */
export const CLIENT_ROLE_ORDER: readonly ClientRole[] = [
  'fleetManager',
  'conductor',
  'financeDirector',
]

export type ClientRole = keyof typeof CLIENT_ROLE_GROUP_NAMES
export type EnterpriseRole = ClientRole | 'clientAdmin' | null

const ROLE_ENTRIES = Object.entries(CLIENT_ROLE_GROUP_NAMES) as [
  ClientRole,
  string,
][]

const ROLE_GROUP_NAME_ALIASES: Record<ClientRole, readonly string[]> = {
  fleetManager: ['Gestionnaire flotte'],
  financeDirector: ['Directeur finance'],
  conductor: [],
}

/** Display names of the assignable functional groups, in tab order. */
export const CLIENT_ROLE_GROUPS: readonly string[] = Object.values(
  CLIENT_ROLE_GROUP_NAMES,
)

/**
 * Case-, accent- and separator-insensitive form of a group name, so that
 * "Directeur financier", "DIRECTEUR_FINANCIER" and "directeur-financier" all
 * match the same role.
 */
function normalizeGroupName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
}

/** Role matching a group display name, or `null` when it is not a client role. */
function roleFromGroupName(name: string): ClientRole | null {
  const target = normalizeGroupName(name)
  return (
    ROLE_ENTRIES.find(([role, name]) =>
      [name, ...ROLE_GROUP_NAME_ALIASES[role]].some(
        (candidate) => normalizeGroupName(candidate) === target,
      ),
    )?.[0] ?? null
  )
}

/** True when `name` is one of the assignable client-entreprise groups. */
export function isClientRoleGroup(name: string): boolean {
  return roleFromGroupName(name) !== null
}

export function getClientRoleLabel(name: string): string {
  const role = roleFromGroupName(name)
  return role ? CLIENT_ROLE_LABELS[role] : name
}

export function isClientAdminGroup(name: string): boolean {
  return normalizeGroupName(name) === normalizeGroupName(CLIENT_ADMIN_GROUP_NAME)
}

/** Returns a functional role, the explicit client-admin role, or no privilege. */
export function resolveEnterpriseRole(
  groups: readonly string[] | undefined | null,
): EnterpriseRole {
  if (!groups || groups.length === 0) return null
  const functionalRole = resolveClientRole(groups)
  if (functionalRole) return functionalRole
  if (groups.some(isClientAdminGroup)) return 'clientAdmin'
  return null
}

/**
 * Builds role ids from the live
 * `GET /authentication/groups/` catalogue, matching names in a normalized way.
 */
export function buildGroupIdsByRole(
  catalogue: readonly { id: number; name: string }[] | null | undefined,
): Partial<Record<ClientRole, number>> {
  const result: Partial<Record<ClientRole, number>> = {}
  for (const group of catalogue ?? []) {
    const role = roleFromGroupName(group.name)
    if (role) result[role] = group.id
  }
  return result
}

export interface ClientRoleUser {
  /** Django group ids from `/users/me/` (`groups`). */
  groupIds?: readonly number[] | null
  /** Django group display names from `/users/me/` (`groups_display`). */
  groups?: readonly string[] | null
}

/**
 * Type guard for the name-only call shape of `resolveClientRole`.
 *
 * `Array.isArray()` narrows to `any[]` and therefore does not remove
 * `readonly string[]` from the union: an explicit predicate is required so the
 * remaining branch is narrowed to `ClientRoleUser`.
 */
function isGroupNameList(
  user: ClientRoleUser | readonly string[],
): user is readonly string[] {
  return Array.isArray(user)
}

/**
 * The single functional role of a user, resolved from their Django groups.
 *
 * 1. The group **id** wins when the catalogue is available (stable
 *    identifier).
 * 2. Otherwise — catalogue not loaded yet, id not in the catalogue, or a
 *    session persisted without ids — the display name from `groups_display`
 *    is used (normalized comparison). Having group ids but no id match must
 *    NOT hide the name fallback, otherwise a sub-user whose catalogue has not
 *    loaded would be treated as an account admin.
 *
 * `null` means "no functional group" (the account admin or a back-office
 * user), never a guessed role.
 */
export function resolveClientRole(
  user: ClientRoleUser | readonly string[] | null | undefined,
  groupIdsByRole: Partial<Record<ClientRole, number>> = {},
): ClientRole | null {
  if (!user) return null

  const groups: readonly string[] = isGroupNameList(user)
    ? user
    : (user.groups ?? [])
  const ids: readonly number[] = isGroupNameList(user) ? [] : (user.groupIds ?? [])
  const byId = (
    Object.entries(groupIdsByRole) as [ClientRole, number][]
  ).find(([, id]) => ids.includes(id))
  if (byId) return byId[0]
  for (const name of groups) {
    const role = roleFromGroupName(name)
    if (role) return role
  }

  return null
}
