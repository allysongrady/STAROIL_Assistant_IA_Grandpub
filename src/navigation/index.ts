// Barrel file: every menu definition of the application.
//
// The sidebar of both client spaces is now derived from the single `MENU`
// config: each entry points to a module of `src/config/clientModules.ts`
// (path, icon, label, permissions), and the sections only decide where the
// entry appears. The public site keeps its own menu.
import { ROUTE_PATHS } from '@/routes/routes'
import type { ClientRole } from '@/lib/clientRoles'
import { getModulePath, resolveClientVariant } from '@/config/clientModules'
import {
  MENU,
  filterMenuForRole,
  filterVisibleMenu,
  type MenuItem,
} from './menuConfig'
import type { ClientSpace, NavigationGroup, NavigationItem } from './types'

export { MENU, filterMenu, filterMenuForRole, filterVisibleMenu, flattenMenu } from './menuConfig'
export type { MenuItem } from './menuConfig'
export { PUBLIC_NAVIGATION_ITEMS } from './publicNavigation'
export type { ClientSpace, NavigationGroup, NavigationItem } from './types'

function toNavigationItem(item: MenuItem): NavigationItem {
  if (!item.icon) {
    throw new Error(`Menu entry "${item.id}" has no icon`)
  }

  return {
    labelKey: item.label,
    path: item.path,
    icon: item.icon,
    ...(item.end ? { end: true } : {}),
  }
}

/**
 * Sidebar groups of the given client space, restricted to the functional role.
 *
 * `null` role means the account admin (full menu of the space). Entries marked
 * `hidden` stay routable but are never rendered.
 */
export function getClientNavigation(
  space: ClientSpace,
  role: ClientRole | null = null,
  isResolvingRole = false,
): NavigationGroup[] {
  return filterVisibleMenu(filterMenuForRole(MENU, space, role, isResolvingRole))
    .filter((section) => (section.children?.length ?? 0) > 0)
    .map((section) => ({
      labelKey: section.label,
      items: (section.children ?? []).filter((child) => Boolean(child.icon)).map(toNavigationItem),
    }))
}

/** Every client-space menu item, flattened — used by the breadcrumb trail. */
export function getAllClientNavigationItems(): NavigationItem[] {
  const byPath = new Map<string, NavigationItem>()

  for (const section of filterVisibleMenu(MENU)) {
    for (const item of section.children ?? []) {
      if (!item.icon || byPath.has(item.path)) continue
      byPath.set(item.path, toNavigationItem(item))
    }
  }

  return [...byPath.values()]
}

/** Landing page of a client space, right after login. */
export function getClientHomePath(
  space: ClientSpace,
  role: ClientRole | null = null,
) {
  return (
    getModulePath('dashboard', resolveClientVariant(space, role)) ??
    ROUTE_PATHS.client.entreprise.dashboard
  )
}

/** Notification entry point of a client space (bell icon in the top bar). */
export function getClientNotificationsPath(space: ClientSpace, role: ClientRole | null = null) {
  return (
    getModulePath('notifications', resolveClientVariant(space, role)) ??
    ROUTE_PATHS.client.entreprise.notifications
  )
}
