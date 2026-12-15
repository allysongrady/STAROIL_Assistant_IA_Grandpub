// Single source of truth for "which client space does the current session
// belong to?".
//
// The backend decides, never the user: `AuthUser.type` is resolved at login
// from `GET /authentication/users/me/?no_pagination=true&expand=client`
// (`client.type_client`). There is no local choice and no guess. `null` only
// means "account without a linked client record" (typically back-office), and
// such a session never gets access to a client space.
import { useAuthStore } from '@/store'
import type { ClientSpace } from '@/navigation'
import type { AccountType } from '@/types'

/** Roles reserved to the STAR OIL back office (they keep the management shell). */
const BACK_OFFICE_ROLES = ['STAFF', 'SUPERUSER']

interface ClientSpaceUser {
  type?: AccountType | null
  roles?: string[]
}

/**
 * Maps the backend account type stored on the session onto a client space.
 *
 * - `entreprise`  → F2
 * - `particulier` → F4
 * - anything else → `null` (unknown: never fall back to a client space)
 *
 * Back-office accounts (STAFF / SUPERUSER) have no linked client, so their
 * `type` stays `null`; they keep the management space (F2). This is based on an
 * explicit role, never on guessing an unknown account type.
 */
export function resolveClientSpace(
  user: ClientSpaceUser | null | undefined,
): ClientSpace | null {
  if (!user) return null
  if (user.type === 'entreprise') return 'entreprise'
  if (user.type === 'particulier') return 'particulier'

  const isBackOffice = user.roles?.some((role) =>
    BACK_OFFICE_ROLES.includes(role),
  )

  return isBackOffice ? 'entreprise' : null
}

/** Client space of the authenticated user, or `null` when signed out/unknown. */
export function useClientSpace(): ClientSpace | null {
  const user = useAuthStore((state) => state.user)

  if (!user) return null

  return resolveClientSpace(user)
}
