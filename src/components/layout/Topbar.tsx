// Client topbar: identity block, global search, and the right-hand action rail.
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import {
  ChevronDown,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  User,
} from 'lucide-react'
import { LanguageSwitcher, Logo, ThemeSwitcher } from '@/components/common'
import { GlobalSearch } from '@/components/layout/GlobalSearch'
import { NotificationsBell } from '@/components/layout/NotificationsBell'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { useProfilePhoto } from '@/pages/profile/photos/profilePhoto'
import { ROUTE_PATHS } from '@/routes/routes'
import { useAuthStore } from '@/store'
import { cn } from '@/lib/utils'

function ProfileMenu() {
  const { t } = useTranslation()
  const user = useAuthStore((state) => state.user)
  const logout = useAuthStore((state) => state.logout)
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  const handleLogout = () => {
    logout()
    navigate(ROUTE_PATHS.home)
  }

  const displayName = `${user?.firstName ?? ''} ${user?.lastName ?? ''}`.trim()
  const initials =
    `${user?.firstName?.[0] ?? ''}${user?.lastName?.[0] ?? ''}`.toUpperCase()

  // Resolves the stored relative media path into a URL the browser can load.
  const photo = useProfilePhoto(user)

  return (
    <div className="relative">
      <button
        type="button"
        aria-label={t('account.profileMenu')}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
            className={cn(
              'hover:bg-accent flex items-center gap-1 rounded-lg p-1.5 transition-colors md:p-1',
              open && 'bg-accent',
            )}
      >
        <Avatar className="size-8">
          {photo && <AvatarImage src={photo} alt={displayName} />}
          <AvatarFallback className="bg-brand/10 text-brand text-xs font-semibold">
            {initials || <User className="size-4" />}
          </AvatarFallback>
        </Avatar>
        <ChevronDown
          className={cn(
            'text-muted-foreground hidden size-3.5 shrink-0 transition-transform sm:block',
            open && 'rotate-180',
          )}
          aria-hidden="true"
        />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="bg-card absolute right-0 z-50 mt-2 w-60 rounded-xl border p-1.5 shadow-lg">
            <div className="border-b px-3 py-2.5">
              <p className="truncate text-sm font-semibold">{displayName}</p>
              <p className="text-muted-foreground truncate text-xs">{user?.email}</p>
            </div>
            <Link
              to={ROUTE_PATHS.client.account.profile}
              onClick={() => setOpen(false)}
              className="hover:bg-accent text-muted-foreground hover:text-foreground mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-sm"
            >
              <User className="size-4" aria-hidden="true" />
              {t('account.profile')}
            </Link>
            <Link
              to={ROUTE_PATHS.client.account.security}
              onClick={() => setOpen(false)}
              className="hover:bg-accent text-muted-foreground hover:text-foreground flex items-center gap-2 rounded-lg px-3 py-2 text-sm"
            >
              <ShieldCheck className="size-4" aria-hidden="true" />
              {t('clientNav.account.security')}
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="hover:bg-accent text-muted-foreground hover:text-foreground flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm"
            >
              <LogOut className="size-4" aria-hidden="true" />
              {t('auth.logout')}
            </button>
          </div>
        </>
      )}
    </div>
  )
}

interface TopbarProps {
  onOpenSidebar: () => void
  sidebarOpen: boolean
}

export function Topbar({ onOpenSidebar, sidebarOpen }: TopbarProps) {
  const { t } = useTranslation()
  const user = useAuthStore((state) => state.user)
  const [searchOpen, setSearchOpen] = useState(false)

  const displayName = `${user?.firstName ?? ''} ${user?.lastName ?? ''}`.trim()
  // Only real fields: the company name when the profile carries one, the email otherwise.
  // const secondary = user?.company?.trim() || user?.email || ''

  return (
    <header className="bg-card/95 supports-[backdrop-filter]:bg-card/80 sticky top-0 z-40 border-b backdrop-blur">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
        {/* Left: hamburger + brand on mobile, identity block from lg. */}
        <div className="flex min-w-0 items-center gap-2 lg:w-56 lg:shrink-0 xl:w-64">
          <Button
            variant="ghost"
            size="icon"
            id="client-sidebar-trigger"
            aria-label={t('common.openMenu')}
            aria-expanded={sidebarOpen}
            aria-controls="client-sidebar"
            className="-ml-2 size-10 rounded-lg lg:hidden"
            onClick={onOpenSidebar}
          >
            <Menu className="size-5" aria-hidden="true" />
          </Button>
          {!sidebarOpen && (
            <Link
              to={ROUTE_PATHS.client.root}
              className="flex min-w-0 items-center gap-2 lg:hidden"
            >
              <Logo
                ariaLabel={t('app.name')}
                className="h-8 shrink-0 object-contain"
              />
              <span className="truncate text-base font-bold tracking-tight">
                {t('app.name')}
              </span>
            </Link>
          )}

          <div className="hidden min-w-0 lg:block">
            <p className="truncate text-sm font-foreground leading-tight mb-2">Bienvenue  {displayName}</p>
            {/* <p className="text-muted-foreground truncate text-xs leading-tight">{secondary}</p> */}
          </div>
        </div>

        {/* Center: search. Second row below the bar on small screens. */}
        <GlobalSearch className="hidden min-w-0 flex-1 md:block" />

        {/* Right: actions rail. */}
        <div className="ml-auto flex shrink-0 items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('layout.openSearch')}
            aria-expanded={searchOpen}
            className="size-10 rounded-lg md:hidden"
            onClick={() => setSearchOpen((value) => !value)}
          >
            <Search className="size-4" aria-hidden="true" />
          </Button>
          <div className="hidden sm:block">
            <ThemeSwitcher />
          </div>
          <div className="hidden md:block">
            <LanguageSwitcher />
          </div>
          <NotificationsBell />
          <ProfileMenu />
        </div>
      </div>

      {searchOpen && (
        <div className="border-t px-4 py-2 md:hidden">
          <GlobalSearch autoFocus onNavigate={() => setSearchOpen(false)} />
        </div>
      )}
    </header>
  )
}