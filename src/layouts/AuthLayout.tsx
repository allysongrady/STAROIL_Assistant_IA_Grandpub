// Split-view layout shared by every authentication screen (`/auth/*`).
//
// Left panel (desktop only): the background photo, tinted with the brand
// gradient, carrying the logo, the value proposition and the feature list.
// Right panel: a plain theme-aware surface (`bg-background`) with the theme /
// language switchers and the page itself, centred and scrollable.
import { useTranslation } from 'react-i18next'
import { Link, Outlet } from 'react-router-dom'
import { CreditCard, Gift, Headset, ShieldCheck } from 'lucide-react'

import { LanguageSwitcher, Logo, ThemeSwitcher } from '@/components/common'
import { ROUTE_PATHS } from '@/routes/routes'

const PANEL_FEATURES = [
  { icon: CreditCard, labelKey: 'auth.panelFeature1' },
  { icon: ShieldCheck, labelKey: 'auth.panelFeature2' },
  { icon: Gift, labelKey: 'auth.panelFeature3' },
  { icon: Headset, labelKey: 'auth.panelFeature4' },
] as const

export function AuthLayout() {
  const { t } = useTranslation()

  return (
    <div className="bg-background text-foreground flex min-h-dvh w-full overflow-hidden">
      {/* Left — brand visual, desktop only */}
      <aside className="relative hidden w-[44%] max-w-[680px] shrink-0 flex-col overflow-hidden bg-[#2d1147] p-10 text-white lg:flex xl:p-12">
        <img
          src="https://images.pexels.com/photos/17948414/pexels-photo-17948414.jpeg"
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          className="absolute inset-0 size-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(135deg,rgba(0,0,0,0.78)_0%,rgba(35,35,35,0.66)_100%)]"
        />

        <div className="relative flex h-full flex-col justify-end gap-10">
          <div>
            <h2 className="max-w-md text-3xl font-bold leading-tight xl:text-[2.6rem]">
              {t('auth.panelTitle')}
            </h2>
            <p className="mt-4 max-w-md text-white/75">{t('auth.panelSubtitle')}</p>

            <ul className="mt-8 space-y-4">
              {PANEL_FEATURES.map((feature) => {
                const Icon = feature.icon
                return (
                  <li key={feature.labelKey} className="flex items-center gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <span className="text-sm font-medium text-white/90">
                      {t(feature.labelKey)}
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>

          <p className="text-xs text-white/70">{t('register.brandingFootnote')}</p>
        </div>
      </aside>

      {/* Right — form surface */}
      <section className="relative flex min-w-0 flex-1 flex-col">
        <header className="flex shrink-0 items-center justify-between gap-3 px-4 py-4 sm:px-8">
          <Link
            to={ROUTE_PATHS.home}
            className="flex w-fit items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
            aria-label={t('app.name')}
          >
            <Logo className="h-16 sm:h-20 lg:h-24" />
          </Link>
          <span className="ml-auto flex items-center gap-2">
            <ThemeSwitcher />
            <LanguageSwitcher />
          </span>
        </header>

        <main className="flex min-h-0 flex-1 flex-col mx-auto overflow-y-auto px-4 pb-8 sm:px-8">
          <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center py-2">
            <Outlet />
          </div>
        </main>
      </section>
    </div>
  )
}
