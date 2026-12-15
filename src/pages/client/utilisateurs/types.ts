// API shapes of the sub-user management (entreprise client admin).
//
// Mirrors the live `User` / `Group` serializers; `groups` are integer PKs on
// write and `groups_display` (names) on read. Passwords are sent only when
// creating a user and are never returned by the API.

/** Paginated envelope returned by the list endpoints. */
export interface PaginatedResponse<T> {
  count: number
  results: T[]
}

/** Django group (functional role), read with `fields=id,name`. */
export interface ClientUserGroup {
  id: number
  name: string
}

/** A user of the connected client (read shape of `/clients/utilisateurs/`). */
export interface ClientUser {
  id: string
  email: string
  username: string
  first_name: string
  last_name: string
  telephone: string | null
  photo: string | null
  is_staff: boolean
  is_superuser: boolean
  is_active: boolean
  client: string | null
  client_display: string | null
  groups: number[]
  groups_display: string[]
  created_at: string
  updated_at: string
}

/**
 * Creation payload, built from the admin form only. Property notes:
 * - `password` is supplied by the admin and handled securely by the backend,
 * - no `client` (the account stays attached to the admin's client),
 * - no `is_staff`, `is_superuser`, `user_permissions`, `photo`,
 * - exactly one group id.
 */
export interface ClientUserCreatePayload {
  email: string
  password: string
  first_name: string
  last_name: string
  telephone?: string
  is_active: boolean
  groups: number[]
}

/** Partial edition (identity fields, status and single group). */
export interface ClientUserUpdatePayload {
  email?: string
  first_name?: string
  last_name?: string
  telephone?: string
  is_active?: boolean
  groups?: number[]
}

/** Query params supported by `GET /clients/utilisateurs/`. */
export interface ClientUsersListParams {
  search?: string
  ordering?: string
  email?: string
  is_active?: boolean
}
