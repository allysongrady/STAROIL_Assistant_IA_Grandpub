// Client layout: shared authenticated shell for both client spaces.
//
// The shell is common; only the sidebar menu changes. Which menu is rendered
// comes from `useClientSpace()` (the existing `AuthUser.type` field), never
// from a duplicated sidebar component or a hard-coded list.
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { LogOut, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { Logo } from '@/components/common'
import { Breadcrumb, Topbar } from '@/components/layout'
import { useClientSpace } from '@/hooks/useClientSpace'
import { useEnterpriseRole } from '@/hooks/useMenu'
import { getClientNavigation } from '@/navigation'
import { ROUTE_PATHS } from '@/routes/routes'
import { prefetchRoute } from '@/routes/lazyPages'
import { useAuthStore } from '@/store'
import { Button } from '@/components/ui/button'
import type { NavigationItem } from '@/navigation/types'
import { cn } from '@/lib/utils'
import { AssistantWidget } from '@/assistant/AssistantWidget'

const SIDEBAR_COLLAPSED_STORAGE_KEY = 'client-sidebar-collapsed'

function getInitialSidebarCollapsed() {
  if (typeof window === 'undefined') return false

  try {
    return window.localStorage.getItem(SIDEBAR_COLLAPSED_STORAGE_KEY) === 'true'
  } catch (error) {
    console.warn('Unable to read the saved sidebar state:', error)
    return false
  }
}

interface SidebarProps {
  onNavigate?: () => void
  onToggleCollapse: () => void
  collapsed: boolean
}

interface SidebarNavItemProps {
  item: NavigationItem
  activePath: string | null
  collapsed: boolean
  onNavigate?: () => void
  onShowTooltip: (label: string, target: HTMLElement) => void
  onHideTooltip: (target: HTMLElement) => void
}

function SidebarNavItem({
  item,
  activePath,
  collapsed,
  onNavigate,
  onShowTooltip,
  onHideTooltip,
}: SidebarNavItemProps) {
  const { t } = useTranslation()
  const Icon = item.icon
  const { pathname } = useLocation()
  const isDashboard =
    item.labelKey === 'clientNav.entreprise.dashboard' &&
    pathname.replace(/\/+$/, '').endsWith('/dashboard')
  const isActive = item.path === activePath || isDashboard

  return (
    <li>
      <Link
        to={item.path}
        onClick={onNavigate}
        aria-current={isActive ? 'page' : undefined}
        onMouseEnter={(event) => {
          prefetchRoute(item.path)
          if (collapsed) onShowTooltip(t(item.labelKey), event.currentTarget)
        }}
        onMouseLeave={(event) => {
          if (document.activeElement !== event.currentTarget) {
            onHideTooltip(event.currentTarget)
          }
        }}
        onFocus={(event) => {
          prefetchRoute(item.path)
          if (collapsed) onShowTooltip(t(item.labelKey), event.currentTarget)
        }}
        onBlur={(event) => {
          if (!event.currentTarget.matches(':hover')) {
            onHideTooltip(event.currentTarget)
          }
        }}
        className={`client-sidebar-link group flex items-center gap-3 px-3 py-2 text-sm ${
          isActive
            ? 'rounded-l-none rounded-r-[var(--radius)]'
            : 'rounded-md'
        }`}
      >
        <Icon
          className="client-sidebar-link-icon size-4 shrink-0"
          aria-hidden="true"
        />
        <span className="client-sidebar-link-label">
          {t(item.labelKey)}
        </span>
      </Link>
    </li>
  )
}

function SidebarContent({
  onNavigate,
  onToggleCollapse,
  collapsed,
}: SidebarProps) {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const [tooltip, setTooltip] = useState<{ label: string; top: number; left: number } | null>(null)
  const space = useClientSpace()
  const { role, isLoading } = useEnterpriseRole()
  const logout = useAuthStore((state) => state.logout)
  const navigate = useNavigate()
  const groups = space
    ? getClientNavigation(
        space,
        role,
        isLoading && !role,
      )
    : []
  const activePath = groups
    .flatMap((group) => group.items)
    .filter(({ path }) => pathname === path || pathname.startsWith(`${path}/`))
    .sort((left, right) => right.path.length - left.path.length)[0]?.path ?? null

  const handleLogout = () => {
    logout()
    navigate(ROUTE_PATHS.home)
  }

  const showTooltip = (label: string, target: HTMLElement) => {
    if (!collapsed || !window.matchMedia('(min-width: 64rem)').matches) return
    const rect = target.getBoundingClientRect()
    setTooltip({
      label,
      top: rect.top + rect.height / 2,
      left: rect.right + 8,
    })
  }

  const hideTooltip = (target: HTMLElement) => {
    if (document.activeElement !== target) setTooltip(null)
  }

  return (
    <>
      <div className="client-sidebar-header flex items-center justify-between gap-2 border-b border-sidebar-border px-4 py-3.5">
        <Link
          to={ROUTE_PATHS.home}
          onClick={(event) => {
            if (collapsed) {
              event.preventDefault()
              onToggleCollapse()
              return
            }
            onNavigate?.()
          }}
          className="client-sidebar-brand flex min-w-0 items-center gap-2"
        >
          <Logo
            ariaLabel={t('app.name')}
            className="h-9 shrink-0 object-contain"
          />
          <span className="client-sidebar-brand-label truncate text-lg font-bold tracking-tight">
            {t('app.name')}
          </span>
        </Link>
        <Button
          variant="ghost"
          size="icon"
          type="button"
          aria-label={t(
            collapsed ? 'layout.expandSidebar' : 'layout.collapseSidebar',
          )}
          aria-expanded={!collapsed}
          aria-controls="client-sidebar"
          onClick={onToggleCollapse}
          className="client-sidebar-collapse-button size-11 shrink-0 focus-visible:ring-2 focus-visible:ring-ring"
        >
          {collapsed ? (
            <PanelLeftOpen className="size-4" aria-hidden="true" />
          ) : (
            <PanelLeftClose className="size-4" aria-hidden="true" />
          )}
        </Button>
      </div>
      <nav
        id="client-sidebar-nav"
        aria-label="Client"
        className="client-sidebar-nav flex-1 overflow-auto p-3"
      >
        {groups.map((group) => (
          <div key={group.labelKey} className="mb-4 last:mb-0">
            <p className="client-sidebar-section-label mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/60">
              {t(group.labelKey)}
            </p>
            <div className="client-sidebar-section-divider" aria-hidden="true" />
            <ul className="space-y-1">
              {group.items.map((item) => (
                <SidebarNavItem
                  key={item.path}
                  item={item}
                  activePath={activePath}
                  collapsed={collapsed}
                  onNavigate={onNavigate}
                  onShowTooltip={showTooltip}
                  onHideTooltip={hideTooltip}
                />
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="space-y-3 border-t border-sidebar-border p-3">
        <Button
          variant="ghost"
          title={collapsed ? t('auth.logout') : undefined}
          className="client-sidebar-logout w-full justify-start text-sidebar-foreground/80 hover:bg-destructive/10 hover:text-destructive"
          onClick={handleLogout}
        >
          <LogOut className="size-4" aria-hidden="true" />
          <span className="client-sidebar-logout-label">{t('auth.logout')}</span>
        </Button>
      </div>
      {tooltip && (
        <span
          className="client-sidebar-tooltip"
          role="tooltip"
          aria-hidden="true"
          style={{ top: tooltip.top, left: tooltip.left }}
        >
          {tooltip.label}
        </span>
      )}
    </>
  )
}

export function ClientLayout() {
  const { t } = useTranslation()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    getInitialSidebarCollapsed,
  )
  const sidebarRef = useRef<HTMLElement>(null)
  const sidebarWasOpen = useRef(false)

  useEffect(() => {
    try {
      window.localStorage.setItem(
        SIDEBAR_COLLAPSED_STORAGE_KEY,
        String(sidebarCollapsed),
      )
    } catch (error) {
      console.warn('Unable to save the sidebar state:', error)
    }
  }, [sidebarCollapsed])

  useEffect(() => {
    if (!sidebarOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [sidebarOpen])

  useEffect(() => {
    const handleCollapseShortcut = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'b') return
      const target = event.target as HTMLElement | null
      if (target && (target.closest('input, textarea, select') || target.isContentEditable)) return
      if (!window.matchMedia('(min-width: 64rem)').matches) return
      event.preventDefault()
      setSidebarCollapsed((value) => !value)
    }
    window.addEventListener('keydown', handleCollapseShortcut)
    return () => window.removeEventListener('keydown', handleCollapseShortcut)
  }, [])

  useEffect(() => {
    if (!sidebarOpen) {
      if (sidebarWasOpen.current) {
        sidebarWasOpen.current = false
        if (!window.matchMedia('(min-width: 64rem)').matches) {
          document.getElementById('client-sidebar-trigger')?.focus()
        }
      }
      return
    }

    sidebarWasOpen.current = true
    sidebarRef.current
      ?.querySelector<HTMLElement>('button:not([disabled]), a[href]')
      ?.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSidebarOpen(false)
        return
      }

      if (event.key !== 'Tab' || !sidebarRef.current) return
      const focusable = Array.from(
        sidebarRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.getClientRects().length > 0)
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      const active = document.activeElement

      if (!first || !last) {
        event.preventDefault()
      } else if (
        event.shiftKey &&
        (active === first || !sidebarRef.current.contains(active))
      ) {
        event.preventDefault()
        last.focus()
      } else if (
        !event.shiftKey &&
        (active === last || !sidebarRef.current.contains(active))
      ) {
        event.preventDefault()
        first.focus()
      }
    }

    const desktopMediaQuery = window.matchMedia('(min-width: 64rem)')
    const handleBreakpointChange = (event: MediaQueryListEvent) => {
      if (event.matches) setSidebarOpen(false)
    }
    desktopMediaQuery.addEventListener('change', handleBreakpointChange)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      desktopMediaQuery.removeEventListener('change', handleBreakpointChange)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [sidebarOpen])

  return (
    <div className="flex h-screen overflow-hidden">
      <AssistantWidget />
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            className="absolute inset-0 bg-foreground/40"
            type="button"
            aria-label={t('common.closeMenu')}
            onClick={() => setSidebarOpen(false)}
          />
        </div>
      )}

      <aside
        id="client-sidebar"
        ref={sidebarRef}
        data-collapsed={sidebarCollapsed}
        role={sidebarOpen ? 'dialog' : undefined}
        aria-modal={sidebarOpen || undefined}
        aria-label={sidebarOpen ? t('app.name') : undefined}
        className={cn(
          'client-sidebar bg-sidebar text-sidebar-foreground h-screen max-w-[85vw] shrink-0 flex-col border-r border-sidebar-border lg:max-w-none',
          sidebarOpen
            ? 'fixed inset-y-0 left-0 z-50 flex shadow-xl lg:static lg:z-auto lg:shadow-none'
            : 'hidden lg:flex',
        )}
    >
        <SidebarContent
          collapsed={sidebarCollapsed}
          onNavigate={() => setSidebarOpen(false)}
          onToggleCollapse={() => setSidebarCollapsed((value) => !value)}
        />
      </aside>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <Topbar
          sidebarOpen={sidebarOpen}
          onOpenSidebar={() => setSidebarOpen(true)}
        />

        <Breadcrumb />
        <main className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
