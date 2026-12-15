// Responsive mobile navigation menu, shown below the header on small screens.
import { useTranslation } from 'react-i18next'
import { Link, NavLink } from 'react-router-dom'
import { PUBLIC_NAVIGATION_ITEMS } from '@/navigation'
import { ROUTE_PATHS } from '@/routes/routes'
import { prefetchRoute } from '@/routes/lazyPages'
import { LanguageSwitcher } from '@/components/common'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface MobileMenuProps {
  open: boolean
  onClose: () => void
}

export function MobileMenu({ open, onClose }: MobileMenuProps) {
  const { t } = useTranslation()

  return (
    <div
      className={cn(
        'overflow-hidden border-b bg-background transition-[max-height,opacity] duration-300 lg:hidden',
        open ? 'max-h-[calc(100vh-4rem)] opacity-100' : 'max-h-0 border-b-0 opacity-0',
      )}
    >
      <nav aria-label="Mobile" className="px-4 py-4">
        <ul className="space-y-1">
          {PUBLIC_NAVIGATION_ITEMS.map((item) => (
            <li key={item.path}>
              <NavLink
                to={item.path}
                end={item.path === ROUTE_PATHS.home}
                onClick={onClose}
                onMouseEnter={() => prefetchRoute(item.path)}
                onFocus={() => prefetchRoute(item.path)}
                className={({ isActive }) =>
                  cn(
                    'flex min-h-11 items-center rounded-md px-3 py-2 text-sm font-semibold transition-colors',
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
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
          <LanguageSwitcher />
          <div className="flex gap-2">
            <Button asChild variant="outline" className="min-h-11 rounded-md px-5 font-semibold">
              <Link to={ROUTE_PATHS.auth.login} onClick={onClose}>
                {t('auth.login')}
              </Link>
            </Button>
            <Button asChild variant="secondary" className="min-h-11 rounded-md bg-[#ff4b00] px-5 font-semibold text-white hover:bg-[#e34200]">
              <Link to={ROUTE_PATHS.auth.register} onClick={onClose}>
                {t('auth.register')}
              </Link>
            </Button>
          </div>
        </div>
      </nav>
    </div>
  )
}
