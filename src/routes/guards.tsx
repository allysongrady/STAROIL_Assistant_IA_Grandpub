// Route guards.
//
// Four levels, all built on top of the same two facts already available in the
// application: `useAuthStore` (is there a session?) and `useClientSpace`
// (which client space does the session belong to?).
//
//   PublicRoute       → anyone, session optional        (`/`, public site)
//   GuestRoute        → signed out only                 (`/auth/*`)
//   ProtectedRoute    → signed in                       (`/client/compte/*`)
//   EnterpriseRoute   → signed in + client entreprise  (`/client/entreprise/*`)
//   ParticulierRoute  → signed in + client particulier (`/client/particulier/*`)
//
// When the account type is unknown (`null`), no client space is granted: the
// user is sent to the shared account pages instead of a guessed space. The
// client space comes from `AuthUser.type` through `useClientSpace()`.
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Skeleton } from '@/components/ui/skeleton'
import { useClientSpace } from '@/hooks/useClientSpace'
import { getClientHomePath } from '@/navigation'
import type { ClientSpace } from '@/navigation'
import { MENU, filterMenu, flattenMenu } from '@/navigation/menuConfig'
import { useEnterpriseRole } from '@/hooks/useMenu'
import { useUser } from '@/services/queries'
import { useAuthStore } from '@/store'
import { ROUTE_PATHS } from './routes'

interface GuardProps {
  /** Children are optional: a guard also works as a pathless layout route. */
  children?: ReactNode
}

interface LocationState {
  from?: Pick<Location, 'pathname' | 'search' | 'hash'>
}

function ClientRouteSkeleton() {
  const { t } = useTranslation()
  return (
    <div className="min-h-[60vh] space-y-5 p-4" aria-busy="true" aria-label={t('common.loading')}>
      <Skeleton className="h-8 w-56" />
      <Skeleton className="h-24 w-full rounded-xl" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Skeleton className="h-36 rounded-xl" />
        <Skeleton className="h-36 rounded-xl" />
        <Skeleton className="h-36 rounded-xl" />
      </div>
    </div>
  )
}

function resolveRedirectTarget(state: unknown): string {
  const from = (state as LocationState | null)?.from

  if (!from?.pathname) return ROUTE_PATHS.client.root

  return `${from.pathname}${from.search ?? ''}${from.hash ?? ''}`
}

/** Renders the children, or the nested route when used as a layout route. */
function GuardOutlet({ children }: GuardProps) {
  return <>{children ?? <Outlet />}</>
}

function useSession() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const accessToken = useAuthStore((state) => state.accessToken)

  return { isSignedIn: Boolean(isAuthenticated && accessToken) }
}

/** Public site: reachable with or without a session. */
export function PublicRoute({ children }: GuardProps) {
  return <GuardOutlet>{children}</GuardOutlet>
}

/** Authentication screens: signed-in users are sent back to where they came from. */
export function GuestRoute({ children }: GuardProps) {
  const { isSignedIn } = useSession()
  const location = useLocation()

  if (isSignedIn) {
    return <Navigate to={resolveRedirectTarget(location.state)} replace />
  }

  return <GuardOutlet>{children}</GuardOutlet>
}

/**
 * Authenticated area, whatever the client space (shared account pages).
 *
 * Pure auth check on purpose: gating the children on a query's `isFetching`
 * unmounts/remounts the subtree on every background refetch, and any nested
 * `useUser()` observer then refetches on mount — an infinite loader loop.
 */
export function ProtectedRoute({ children }: GuardProps) {
  const { isSignedIn } = useSession()
  const location = useLocation()

  if (!isSignedIn) {
    return (
      <Navigate to={ROUTE_PATHS.auth.login} state={{ from: location }} replace />
    )
  }

  return <GuardOutlet>{children}</GuardOutlet>
}

/**
 * Menu-based route check: the current path must belong to a leaf entry allowed
 * for the resolved space.
 *
 * `filterMenu()` applies `canAccess()` — the same helper the sidebar uses — so
 * menu visibility and route access can never drift apart. Entries marked
 * `hidden` are kept here (routable, not rendered). Unknown paths stay blocked:
 * `ProtectedRoute` already requires a session and each space guard restricts its
 * own subtree.
 */
function isPathAllowedForSpace(
  pathname: string,
  space: ClientSpace,
  user: ReturnType<typeof useAuthStore.getState>['user'],
  groupIdsByRole?: ReturnType<typeof useEnterpriseRole>['groupIdsByRole'],
): boolean {
  if (
    pathname === ROUTE_PATHS.client.entreprise.root ||
    pathname === ROUTE_PATHS.client.particulier.root
  ) return true
  const leaves = flattenMenu(filterMenu(MENU, space, user, groupIdsByRole)).filter(
    (item) => !item.children || item.children.length === 0,
  )

  return leaves.some(
    (item) => pathname === item.path || pathname.startsWith(`${item.path}/`),
  )
}

/**
 * Client-space guard shared by `EnterpriseRoute` and `ParticulierRoute`.
 *
 * - A signed-in user landing on the other space is redirected to their own home.
 * - A user whose account type is unknown (`space === null`) must never be given
 *   access to EITHER client space: they are sent to the shared account pages.
 * - A signed-in user on a route their menu does not allow is sent back to the
 *   home of their own space.
 */
function ClientSpaceRoute({ expected, children }: GuardProps & { expected: ClientSpace }) {
  const { isSignedIn } = useSession()
  const space = useClientSpace()
  const location = useLocation()
  const user = useAuthStore((state) => state.user)
  const { groupIdsByRole, isLoading: isRoleLoading, role } = useEnterpriseRole()
  const { isFetching: isUserLoading } = useUser()

  if (!isSignedIn) {
    return (
      <Navigate to={ROUTE_PATHS.auth.login} state={{ from: location }} replace />
    )
  }

  // Unknown account type: do not guess a space, fall back to the account area.
  if (space === null) {
    if (isUserLoading) return <ClientRouteSkeleton />
    return <Navigate to={ROUTE_PATHS.client.account.profile} replace />
  }

  if (space !== expected) {
    return <Navigate to={getClientHomePath(space, role)} replace />
  }

  if (expected === 'entreprise' && isRoleLoading) {
    return <ClientRouteSkeleton />
  }

  if (!isPathAllowedForSpace(location.pathname, space, user, groupIdsByRole)) {
    return <Navigate to={getClientHomePath(space, role)} replace />
  }

  return <GuardOutlet>{children}</GuardOutlet>
}

/** F2 — enterprise client space (fleet managers, finance department). */
export function EnterpriseRoute({ children }: GuardProps) {
  return <ClientSpaceRoute expected="entreprise">{children}</ClientSpaceRoute>
}

/** Fleet-manager route tree; it reuses the enterprise client shell and pages. */
export function GestionnaireFlotteRoute({ children }: GuardProps) {
  const { isSignedIn } = useSession()
  const space = useClientSpace()
  const location = useLocation()
  const { role, isLoading } = useEnterpriseRole()
  const { isFetching: isUserLoading } = useUser()

  if (!isSignedIn) {
    return <Navigate to={ROUTE_PATHS.auth.login} state={{ from: location }} replace />
  }
  if (space === null && isUserLoading) return <ClientRouteSkeleton />
  if (space !== 'entreprise') {
    return <Navigate to={space ? getClientHomePath(space) : ROUTE_PATHS.client.account.profile} replace />
  }
  if (isLoading) return <ClientRouteSkeleton />
  if (role !== 'fleetManager') {
    return <Navigate to={getClientHomePath(space, role)} replace />
  }
  return <GuardOutlet>{children}</GuardOutlet>
}

/** Finance-director route tree; it reuses the existing enterprise pages. */
export function DirecteurFinancierRoute({ children }: GuardProps) {
  const { isSignedIn } = useSession()
  const space = useClientSpace()
  const location = useLocation()
  const { role, isLoading } = useEnterpriseRole()
  const { isFetching: isUserLoading } = useUser()

  if (!isSignedIn) {
    return <Navigate to={ROUTE_PATHS.auth.login} state={{ from: location }} replace />
  }
  if (space === null && isUserLoading) return <ClientRouteSkeleton />
  if (space !== 'entreprise') {
    return <Navigate to={space ? getClientHomePath(space) : ROUTE_PATHS.client.account.profile} replace />
  }
  if (isLoading) return <ClientRouteSkeleton />
  if (role !== 'financeDirector') {
    return <Navigate to={getClientHomePath(space, role)} replace />
  }
  return <GuardOutlet>{children}</GuardOutlet>
}

/** F4 — individual customer space. */
export function ParticulierRoute({ children }: GuardProps) {
  return <ClientSpaceRoute expected="particulier">{children}</ClientSpaceRoute>
}

/** `/client` → the home page of the client space the session belongs to. */
export function ClientSpaceRedirect() {
  const { isSignedIn } = useSession()
  const space = useClientSpace()
  const { role, isLoading: isRoleLoading } = useEnterpriseRole()
  // Keeps `/users/me/?expand=client` fresh: a session restored from storage may
  // still carry an unresolved type from a previous version of the app.
  const { isFetching } = useUser()

  if (!isSignedIn) {
    return <Navigate to={ROUTE_PATHS.auth.login} replace />
  }

  // Account type still being resolved by the backend: wait for it instead of
  // guessing a space.
  if (space === null && isFetching) {
    return <ClientRouteSkeleton />
  }

  // No linked client and not a back-office account: keep the shared account
  // area rather than inventing a space.
  if (space === null) {
    return <Navigate to={ROUTE_PATHS.client.account.profile} replace />
  }

  if (space === 'entreprise' && isRoleLoading) return <ClientRouteSkeleton />

  return <Navigate to={getClientHomePath(space, role)} replace />
}
