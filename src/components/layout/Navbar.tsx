// Main navigation bar rendered in the public layout header (desktop only).
import { useTranslation } from 'react-i18next'
import { NavLink } from 'react-router-dom'
import { PUBLIC_NAVIGATION_ITEMS } from '@/navigation'
import { ROUTE_PATHS } from '@/routes/routes'
import { prefetchRoute } from '@/routes/lazyPages'
import { cn } from '@/lib/utils'

export function Navbar() {
  const { t } = useTranslation()

  return (
    <nav aria-label="Main" className="hidden lg:block">
      <ul className="flex items-center gap-1.5">
        {PUBLIC_NAVIGATION_ITEMS.map((item) => (
          <li key={item.path}>
            <NavLink
              to={item.path}
              end={item.path === ROUTE_PATHS.home}
              onMouseEnter={() => prefetchRoute(item.path)}
              onFocus={() => prefetchRoute(item.path)}
              className={({ isActive }) =>
                cn(
                  'inline-flex min-h-11 items-center rounded-full px-4 py-2 text-sm font-semibold tracking-wide transition-colors',
                  isActive
                    ? 'text-brand'
                    : 'text-muted-foreground hover:text-foreground',
                )
              }
            >
              {t(item.labelKey)}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
