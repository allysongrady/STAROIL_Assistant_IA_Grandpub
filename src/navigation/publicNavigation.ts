// Navigation links of the public site (header, desktop navbar, mobile menu and
// footer). Kept in `navigation/` next to the two authenticated menus so every
// menu definition of the application lives in the same place.
import type { RoutePath } from '@/routes/routes'
import { ROUTE_PATHS } from '@/routes/routes'

export interface PublicNavigationItem {
  labelKey: string
  path: RoutePath
}

export const PUBLIC_NAVIGATION_ITEMS: PublicNavigationItem[] = [
  { labelKey: 'navigation.home', path: ROUTE_PATHS.home },
  { labelKey: 'navigation.about', path: ROUTE_PATHS.about },
  { labelKey: 'navigation.offers', path: ROUTE_PATHS.offres },
  { labelKey: 'navigation.stations', path: ROUTE_PATHS.stations },
  { labelKey: 'navigation.news', path: ROUTE_PATHS.news },
  { labelKey: 'navigation.contact', path: ROUTE_PATHS.contact },
]
