// Shared types of the navigation layer.
//
// A navigation file only *declares* menus: it never reads the session, never
// decides permissions and never imports React. Which menu is rendered is the
// responsibility of `ClientLayout` (layout shell) and of the route guards.
import type { LucideIcon } from 'lucide-react'
import type { RoutePath } from '@/routes/routes'

/**
 * The two client spaces of the application.
 * - `entreprise`  (F2) fleet managers and finance department
 * - `particulier` (F4) individual customers
 */
export type ClientSpace = 'entreprise' | 'particulier'

export interface NavigationItem {
  /** i18n key of the entry label. */
  labelKey: string
  path: RoutePath
  icon: LucideIcon
  /** Match the path exactly instead of by prefix (used by root entries). */
  end?: boolean
}

export interface NavigationGroup {
  /** i18n key of the group heading. */
  labelKey: string
  items: NavigationItem[]
}
