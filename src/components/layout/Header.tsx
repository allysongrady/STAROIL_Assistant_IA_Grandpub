// Page header: sticky top bar with branding, desktop navigation and actions.
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { LanguageSwitcher, ThemeSwitcher } from '@/components/common'
import { Button } from '@/components/ui/button'
import { ROUTE_PATHS } from '@/routes/routes'
import { MobileMenu } from './MobileMenu'
import { Navbar } from './Navbar'
import { Logo } from '@/components/common'

export function Header() {
  const { t } = useTranslation()
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          to={ROUTE_PATHS.home}
          className="flex shrink-0 items-center gap-2 rounded-md"
        >
          <Logo ariaLabel={t('app.name')} />
        </Link>

        <Navbar />

        <div className="flex items-center gap-2">
          <ThemeSwitcher />
          <LanguageSwitcher />
          <Button asChild variant="outline" className="hidden min-h-11 rounded-md px-5 text-sm font-semibold sm:inline-flex">
            <Link to={ROUTE_PATHS.auth.login}>{t('auth.login')}</Link>
          </Button>
          <Button asChild className="hidden min-h-11 rounded-md px-5 text-sm font-semibold sm:inline-flex">
            <Link to={ROUTE_PATHS.auth.register}>{t('auth.register')}</Link>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-expanded={menuOpen}
            aria-label={t(menuOpen ? 'common.closeMenu' : 'common.openMenu')}
            className="size-11 rounded-full hover:bg-accent hover:text-brand lg:hidden"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? (
              <X aria-hidden="true" />
            ) : (
              <Menu aria-hidden="true" />
            )}
          </Button>
        </div>
      </div>
      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} />
    </header>
  )
}
