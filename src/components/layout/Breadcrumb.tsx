// Client breadcrumb, derived from the current user's navigation only.
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { useClientSpace, useSpaceRoutes } from '@/hooks'
import { useEnterpriseRole } from '@/hooks/useMenu'
import { getClientNavigation } from '@/navigation'
import { ROUTE_PATHS } from '@/routes/routes'

interface BreadcrumbItem {
  path: string
  labelKey: string
}

const FLEET_TAB_LABELS: Record<string, string> = {
  vehicules: 'clientNav.entreprise.vehicles',
  conducteurs: 'clientNav.entreprise.drivers',
  affectations: 'clientNav.entreprise.assignments',
  profils: 'clientNav.entreprise.profiles',
}

function matchesPath(pathname: string, path: string): boolean {
  return pathname === path || pathname.startsWith(`${path}/`)
}

export function Breadcrumb() {
  const { t } = useTranslation()
  const { pathname, search } = useLocation()
  const space = useClientSpace()
  const { role, isLoading: isRoleLoading } = useEnterpriseRole()
  const routes = useSpaceRoutes()

  if (!space || (space === 'entreprise' && isRoleLoading)) return null

  const isAccountPath = matchesPath(pathname, ROUTE_PATHS.client.account.root)
  const navigation = getClientNavigation(space, role)
  const rootCrumb: BreadcrumbItem = isAccountPath
    ? { path: ROUTE_PATHS.client.account.root, labelKey: 'clientNav.account.section' }
    : role === 'fleetManager'
      ? {
          path: ROUTE_PATHS.client.gestionnaireFlotte.root,
          labelKey: 'navigation.home',
        }
      : role === 'financeDirector'
        ? {
            path: ROUTE_PATHS.client.directeurFinancier.root,
            labelKey: 'navigation.home',
          }
        : space === 'entreprise'
          ? { path: ROUTE_PATHS.client.entreprise.root, labelKey: 'navigation.home' }
          : { path: ROUTE_PATHS.client.particulier.root, labelKey: 'navigation.home' }

  const menuCrumbs = navigation
    .flatMap((group) => group.items)
    .filter((item) => matchesPath(pathname, item.path))
    .map((item) => ({ path: item.path, labelKey: item.labelKey }))

  const uniqueItems = new Map<string, BreadcrumbItem>()
  for (const item of [rootCrumb, ...menuCrumbs]) {
    if (!uniqueItems.has(item.path)) uniqueItems.set(item.path, item)
  }
  const crumbs = [...uniqueItems.values()].sort(
    (left, right) => left.path.length - right.path.length,
  )

  let fleetTabPath: string | null = null
  let fleetCurrentPath: string | null = null
  if (routes.flotte && matchesPath(pathname, routes.flotte)) {
    const queryTab = new URLSearchParams(search).get('tab')
    const nestedTab = pathname.slice(routes.flotte.length).split('/').filter(Boolean)[0]
    const tab = queryTab ?? nestedTab
    const labelKey = tab ? FLEET_TAB_LABELS[tab] : undefined
    if (tab && labelKey) {
      fleetTabPath = `${routes.flotte}?tab=${tab}`
      fleetCurrentPath = nestedTab ? `${routes.flotte}/${nestedTab}` : routes.flotte
      if (!crumbs.some((crumb) => crumb.path === fleetTabPath)) {
        crumbs.push({ path: fleetTabPath, labelKey })
      }
    }
  }

  const lastPath = fleetCurrentPath ?? crumbs[crumbs.length - 1]?.path ?? ''
  const tail = lastPath && pathname.startsWith(lastPath)
    ? pathname.slice(lastPath.length).split('/').filter(Boolean)
    : []

  if (tail.length > 0) {
    crumbs.push({ path: pathname, labelKey: 'common.details' })
  }

  return (
    <nav aria-label="Breadcrumb" className="border-b bg-muted/40">
      <ol className="flex max-w-7xl flex-wrap items-center gap-1.5 px-4 py-3 text-sm sm:px-6 lg:px-8">
        {crumbs.map((crumb, index) => {
          const isCurrent = index === crumbs.length - 1
          return (
            <li key={`${crumb.path}-${index}`} className="flex items-center gap-1.5">
              {index > 0 && <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />}
              {isCurrent ? (
                <span aria-current="page" className="font-medium">{t(crumb.labelKey)}</span>
              ) : (
                <Link to={crumb.path} className="text-muted-foreground transition-colors hover:text-foreground">
                  {t(crumb.labelKey)}
                </Link>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
