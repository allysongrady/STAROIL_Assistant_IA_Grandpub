import { apiClient } from '@/lib'
import type { AccountType } from '@/types'
import { useAuthStore } from '../store'
import type { AuthUser, LoginPayload, LoginResponse } from '../types'

// `client` as returned by `/authentication/users/me/?no_pagination=true&expand=client`.
// `type_client` is the `TypeClient` id from `GET /core/types-client/`.
interface ApiClient {
  id: string
  type_client?: number | null
  type_client_id?: number | null
  type_client_display: string | null
  raison_sociale?: string | null
}

interface ApiUser {
  id: string
  email: string
  username: string
  first_name: string
  last_name: string
  telephone: string | null
  /**
   * UUID string by default; nested `ApiClient` when the request carries
   * `?expand=client` — the only shape that exposes `type_client`.
   */
  client: string | ApiClient | null
  client_display: string | null
  photo: string | null
  is_staff: boolean
  is_superuser: boolean
  is_active: boolean
  groups?: number[] | null
  groups_display?: string[] | null
  created_at: string
  updated_at: string
  /** Optional explicit override, should the backend add it later. */
  type?: AccountType | null
}

interface TokenPairResponse {
  access: string
  refresh: string
}

interface TokenRefreshResponse {
  access: string
}

// `TypeClient` ids from `GET /core/types-client/`, exposed by
// `/users/me/?expand=client` as `client.type_client`. The numeric code is the
// stable key: every business kind (PME, grande entreprise, ONG, administration)
// belongs to the enterprise space, only `PARTICULIER` belongs to F4.
const ACCOUNT_TYPE_BY_TYPE_CLIENT: Record<number, AccountType> = {
  6: 'entreprise', // PME
  7: 'entreprise', // GRANDE_ENTREPRISE
  8: 'entreprise', // ADMINISTRATION
  9: 'entreprise', // ONG
  10: 'particulier', // PARTICULIER
  11: 'entreprise', // ENTREPRISE
}

// Fallback used only when the numeric code is absent (e.g. a PATCH response,
// which never carries `expand`). Labels come from `client.type_client_display`.
const ACCOUNT_TYPE_BY_LABEL: Record<string, AccountType> = {
  entreprise: 'entreprise',
  'grande entreprise': 'entreprise',
  pme: 'entreprise',
  administration: 'entreprise',
  ong: 'entreprise',
  societe: 'entreprise',
  professionnel: 'entreprise',
  business: 'entreprise',
  corporate: 'entreprise',
  particulier: 'particulier',
  individuel: 'particulier',
  'personne physique': 'particulier',
}

function normalizeAccountTypeLabel(label: string): string {
  return label
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .trim()
}

/**
 * Normalizes the polymorphic `client` field: a UUID string on the plain
 * serializer, a nested object with `?expand=client`. `clientId` stays usable
 * in both cases, which keeps PATCH responses consistent with login.
 */
interface ResolvedClient {
  clientId: string | null
  typeClient: number | null
  typeClientLabel: string | null
}

function resolveApiClient(apiUser: ApiUser): ResolvedClient {
  const client = apiUser.client

  if (client == null) {
    return { clientId: null, typeClient: null, typeClientLabel: null }
  }

  if (typeof client === 'string') {
    return { clientId: client, typeClient: null, typeClientLabel: null }
  }

  return {
    clientId: client.id ?? null,
    typeClient:
      typeof client.type_client === 'number'
        ? client.type_client
        : typeof client.type_client_id === 'number'
          ? client.type_client_id
          : null,
    typeClientLabel: client.type_client_display ?? null,
  }
}

/**
 * Account type of the session, resolved by the backend only — never guessed.
 * Priority: explicit `type` override → known numeric client type → known label.
 */
function resolveAccountType(apiUser: ApiUser): AccountType | null {
  if (apiUser.type === 'entreprise' || apiUser.type === 'particulier') {
    return apiUser.type
  }

  const client = resolveApiClient(apiUser)

  const typeFromId =
    client.typeClient == null
      ? undefined
      : ACCOUNT_TYPE_BY_TYPE_CLIENT[client.typeClient]
  if (typeFromId) return typeFromId

  return (
    ACCOUNT_TYPE_BY_LABEL[normalizeAccountTypeLabel(client.typeClientLabel ?? '')] ??
    null
  )
}

// The account type comes from the backend only:
// `GET /authentication/users/me/?no_pagination=true&expand=client` exposes
// `client.type_client`. There is no local fallback and no user-declared space.

// Maps the backend's flat User shape onto the frontend's AuthUser shape.
// `type` drives the client space (F2 entreprise / F4 particulier) through
// `useClientSpace()`: layout menu, navigations and route guards all read it.
function apiUserToAuthUser(apiUser: ApiUser, type: AccountType | null): AuthUser {
  const client = resolveApiClient(apiUser)
  const roles: string[] = []
  if (apiUser.is_superuser) roles.push('SUPERUSER')
  if (apiUser.is_staff) roles.push('STAFF')
  if (roles.length === 0) roles.push('USER')

  return {
    id: apiUser.id,
    email: apiUser.email,
    firstName: apiUser.first_name,
    lastName: apiUser.last_name,
    phone: apiUser.telephone ?? '',
    clientId: client.clientId,
    clientDisplay: apiUser.client_display,
    typeClient: client.typeClient,
    photo: apiUser.photo ?? null,
    type,
    balance: 0,
    loyaltyPoints: 0,
    roles,
    /** Django group display names (`groups_display`). */
    groups: apiUser.groups_display ?? [],
    /**
     * Django group ids (`groups`) — the stable key used to resolve the
     * functional role (see `@/lib/clientRoles`).
     */
    groupIds: apiUser.groups ?? [],
    isActive: apiUser.is_active,
    createdAt: apiUser.created_at,
  }
}

function requireCurrentUser(): AuthUser {
  const current = useAuthStore.getState().user
  if (current == null) {
    throw new Error('Not authenticated.')
  }
  return current
}

export async function login(payload: LoginPayload): Promise<LoginResponse> {
  // S'assurer qu'une session périmée restée dans le stockage ne puisse pas
  // déclencher un rafraîchissement avec l'ancien refresh token pendant la
  // connexion (le store est persisté entre deux visites).
  useAuthStore.getState().logout()

  // `auth: false` : ne joindre aucun jeton périmé à la requête de token et ne
  // pas tenter de refresh sur un 401 (les identifiants envoyés suffisent).
  const { data: tokens } = await apiClient.post<TokenPairResponse>(
    '/authentication/token/',
    {
      email: payload.email,
      password: payload.password,
    },
    { auth: false, retry: false },
  )

  // Le jeton fraîchement obtenu est passé explicitement : le store n'est pas
  // encore à jour. `retry: false` évite un refresh basé sur l'ancien jeton.
  // `expand=client` est le seul shape qui porte `client.type_client`, la clé
  // backend qui décide de l'espace (entreprise vs particulier).
  const { data: apiUser } = await apiClient.get<ApiUser>(
    '/authentication/users/me/?no_pagination=true&expand=client',
    {
      headers: { Authorization: `Bearer ${tokens.access}` },
      retry: false,
    },
  )

  // The backend is the single source of truth: no local space choice.
  const user = apiUserToAuthUser(apiUser, resolveAccountType(apiUser))
  const authTokens = { accessToken: tokens.access, refreshToken: tokens.refresh }

  useAuthStore.getState().login(authTokens, user, payload.rememberMe)

  return { user, tokens: authTokens }
}

export async function getCurrentUser(): Promise<AuthUser> {
  const { data } = await apiClient.get<ApiUser>(
    '/authentication/users/me/?no_pagination=true&expand=client',
  )
  const user = apiUserToAuthUser(data, resolveAccountType(data))
  useAuthStore.getState().setUser(user)
  return user
}

// The /users/me/ endpoint is read-only; profile edits go through
// PATCH /authentication/users/{id}/ with the fields the serializer accepts.
export async function updateCurrentUser(
  values: { firstName: string; lastName: string; email: string; phone?: string },
): Promise<AuthUser> {
  const current = requireCurrentUser()
  const { data } = await apiClient.patch<ApiUser>(
    `/authentication/users/${current.id}/`,
    {
      first_name: values.firstName,
      last_name: values.lastName,
      email: values.email,
      ...(values.phone === undefined ? {} : { telephone: values.phone }),
    },
  )
  // PATCH responses never carry `expand=client`, so the account type and the
  // raw `type_client` code are kept from the current session.
  // They also use the `UserUpdate` serializer, which omits `created_at`,
  // `groups_display` and `client_display`: those values must be preserved from
  // the session, otherwise the profile page crashes on `formatDate(createdAt)`.
  return {
    ...apiUserToAuthUser(data, current.type),
    roles: current.roles,
    typeClient: current.typeClient,
    clientDisplay: current.clientDisplay ?? null,
    groups: current.groups ?? [],
    groupIds: current.groupIds ?? [],
    createdAt: current.createdAt,
  }
}

// `photo` is an ImageField on the same serializer, so it has to be sent as
// multipart/form-data — a JSON payload would be rejected.
// Only the file itself is appended: a PATCH applies every field present in the
// body, so re-sending first_name / last_name / email would overwrite the stored
// identity with the local session values on every avatar change.
// DRF needs an explicit Accept to answer a validation error with JSON.
async function patchUserPhoto(photo: File | ''): Promise<AuthUser> {
  const current = requireCurrentUser()
  const form = new FormData()
  form.append('photo', photo)

  const { data } = await apiClient.patch<ApiUser>(
    `/authentication/users/${current.id}/`,
    form,
    { headers: { Accept: 'application/json' } },
  )
  // PATCH responses never carry `expand=client`, so the account type and the
  // raw `type_client` code are kept from the current session.
  // They also use the `UserUpdate` serializer, which omits `created_at`,
  // `groups_display` and `client_display`: those values must be preserved from
  // the session, otherwise the profile page crashes on `formatDate(createdAt)`.
  return {
    ...apiUserToAuthUser(data, current.type),
    roles: current.roles,
    typeClient: current.typeClient,
    clientDisplay: current.clientDisplay ?? null,
    groups: current.groups ?? [],
    groupIds: current.groupIds ?? [],
    createdAt: current.createdAt,
  }
}

// Stores the picked image in the database and returns the updated user
// (its `photo` field holds the URL served by the backend).
export async function updateCurrentUserPhoto(file: File): Promise<AuthUser> {
  return patchUserPhoto(file)
}

// Removes the profile picture from the database.
export async function removeCurrentUserPhoto(): Promise<AuthUser> {
  return patchUserPhoto('')
}

export async function refreshToken(refresh: string): Promise<{ accessToken: string }> {
  const { data } = await apiClient.post<TokenRefreshResponse>('/authentication/token/refresh/', {
    refresh,
  })
  return { accessToken: data.access }
}

export async function logout(): Promise<void> {
  try {
    await apiClient.post('/authentication/logout/')
  } finally {
    // Clear local state even if the server call fails — an unreachable
    // backend shouldn't strand the user in a logged-in UI state.
    useAuthStore.getState().logout()
  }
}

export async function forgotPassword(email: string): Promise<void> {
  await apiClient.post('/authentication/password-reset/request-otp/', { email })
}

export async function verifyOtp(email: string, otp: string): Promise<void> {
  // No resetToken concept server-side — confirm-reset takes email + otp again.
  await apiClient.post('/authentication/password-reset/verify-otp/', { email, otp })
}

export async function resetPassword(email: string, otp: string, newPassword: string): Promise<void> {
  await apiClient.post('/authentication/password-reset/confirm/', {
    email,
    otp,
    new_password: newPassword,
  })
}