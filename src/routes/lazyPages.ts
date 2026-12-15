// Lazy page loaders of the application.
//
// Keeping them in a dedicated module keeps `AppRouter.tsx` focused on the route
// tree itself, and preserves the code splitting per feature: each page stays in
// its own chunk, named after the folder it belongs to.
//
// Depuis la refonte, toutes les pages client vivent dans `src/pages/client/*`.
// `entreprise/` et `particulier/` ne sont plus des dossiers de pages.
import { createElement, lazy, Suspense } from 'react'
import type { ComponentType } from 'react'
import { useLocation } from 'react-router-dom'
import { ROUTE_PATHS } from './routes'

function lazyPage(loader: () => Promise<Record<string, unknown>>, name: string) {
  const LazyComponent = lazy(() =>
    loader().then((module) => ({ default: module[name] as ComponentType })),
  )

  return function PageWithSuspense() {
    const location = useLocation()

    return createElement(
      'div',
      {
        key: location.pathname,
        className: 'motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-200',
      },
      createElement(
        Suspense,
        {
          fallback: createElement(
            'div',
            {
              className: 'space-y-4 p-1',
              role: 'status',
              'aria-label': 'Chargement de la page',
            },
            createElement('div', {
              className: 'h-8 w-48 animate-pulse rounded-md bg-muted',
            }),
            createElement('div', {
              className: 'h-40 animate-pulse rounded-md bg-muted',
            }),
          ),
        },
        createElement(LazyComponent),
      ),
    )
  }
}

const { entreprise, particulier, account } = ROUTE_PATHS.client

const routePreloaders: Record<string, () => Promise<unknown>> = {
  [ROUTE_PATHS.home]: () => import('@/pages/public/home'),
  [ROUTE_PATHS.about]: () => import('@/pages/public/about'),
  [ROUTE_PATHS.offres]: () => import('@/pages/public/offres'),
  [ROUTE_PATHS.stations]: () => import('@/pages/public/stations'),
  [ROUTE_PATHS.news]: () => import('@/pages/public/news'),
  [ROUTE_PATHS.contact]: () => import('@/pages/public/contact'),
  [ROUTE_PATHS.commandes]: () => import('@/pages/client/supports/order'),
  [entreprise.dashboard]: () => import('@/pages/client/dashboard'),
  [entreprise.transactions]: () => import('@/pages/client/transactions'),
  [entreprise.supports]: () => import('@/pages/client/supports'),
  [entreprise.flotte]: () => import('@/pages/client/flotte'),
  // [entreprise.fidelite]: () => import('@/pages/client/fidelite'),
  [entreprise.incidents]: () => import('@/pages/client/incidents'),
  [entreprise.notifications]: () => import('@/pages/client/notifications'),
  [entreprise.autorisations]: () => import('@/pages/client/utilisateurs'),
  [particulier.dashboard]: () => import('@/pages/client/dashboard'),
  [particulier.transactions]: () => import('@/pages/client/transactions'),
  [particulier.commandes]: () => import('@/pages/client/commandes'),
  [particulier.supports]: () => import('@/pages/client/supports'),
  // [particulier.fidelite]: () => import('@/pages/client/fidelite'),
  [particulier.incidents]: () => import('@/pages/client/incidents'),
  [particulier.notifications]: () => import('@/pages/client/notifications'),
  [particulier.flotte]: () => import('@/pages/client/flotte'),
  [account.security]: () => import('@/pages/account/settings'),
  [account.profile]: () => import('@/pages/profile'),
}

export function prefetchRoute(path: string): void {
  const preload = routePreloaders[path]
  if (!preload) return

  void preload().catch((error: unknown) => {
    console.error(`Unable to prefetch route "${path}":`, error)
  })
}

// -----------------------------------------------------------------------------
// Public pages — pages/public/*
// -----------------------------------------------------------------------------
export const HomePage = lazyPage(() => import('@/pages/public/home'), 'HomePage')
export const AboutPage = lazyPage(() => import('@/pages/public/about'), 'AboutPage')
export const OffersPage = lazyPage(() => import('@/pages/public/offres'), 'OffersPage')
export const StationsPage = lazyPage(() => import('@/pages/public/stations'), 'StationsPage')
export const NewsPage = lazyPage(() => import('@/pages/public/news'), 'NewsPage')
export const NewsArticleDetailPage = lazyPage(
  () => import('@/pages/public/news'),
  'NewsArticleDetailPage',
)
export const ContactPage = lazyPage(() => import('@/pages/public/contact'), 'ContactPage')
export const NotFoundPage = lazyPage(() => import('@/pages/public/not-found'), 'NotFoundPage')

// -----------------------------------------------------------------------------
// Auth pages — pages/auth/*
// -----------------------------------------------------------------------------
export const LoginPage = lazyPage(() => import('@/pages/auth/login'), 'LoginPage')
export const RegisterPage = lazyPage(() => import('@/pages/auth/register'), 'RegisterPage')
export const EmailVerificationPage = lazyPage(
  () => import('@/pages/auth/email-verification'),
  'EmailVerificationPage',
)
export const OtpVerifyPage = lazyPage(() => import('@/pages/auth/otp-verify'), 'OtpVerifyPage')
export const ForgotPasswordPage = lazyPage(
  () => import('@/pages/auth/forgot-password'),
  'ForgotPasswordPage',
)
export const ResetPasswordPage = lazyPage(
  () => import('@/pages/auth/reset-password'),
  'ResetPasswordPage',
)

// -----------------------------------------------------------------------------
// Client space — pages/client/*
// -----------------------------------------------------------------------------
export const DashboardPage = lazyPage(() => import('@/pages/client/dashboard'), 'DashboardPage')

export const TransactionsPage = lazyPage(
  () => import('@/pages/client/transactions'),
  'TransactionsPage',
)

export const HistoriquePage = lazyPage(
  () => import('@/pages/client/historique'),
  'HistoriquePage',
)

export const CommandesPage = lazyPage(() => import('@/pages/client/commandes'), 'CommandesPage')

export const NotificationsPage = lazyPage(
  () => import('@/pages/client/notifications'),
  'NotificationsPage',
)

export const FlottePage = lazyPage(() => import('@/pages/client/flotte'), 'FlottePage')

export const SupportsPage = lazyPage(
  () => import('@/pages/client/supports'),
  'EnterpriseSupportsPage',
)
export const ParticulierSupportsPage = lazyPage(
  () => import('@/pages/client/supports'),
  'ParticulierSupportsPage',
)
export const SupportRechargePage = lazyPage(
  () => import('@/pages/client/supports'),
  'SupportRechargePage',
)
export const SupportTransferPage = lazyPage(
  () => import('@/pages/client/supports'),
  'SupportTransferPage',
)

// Parcours de commande exposé par les URLs historiques `/commandes`.
export const OrderCommandesPage = lazyPage(
  () => import('@/pages/client/supports/order'),
  'CommandesPage',
)

export const UsersPage = lazyPage(
  () => import('@/pages/client/utilisateurs'),
  'EnterpriseUsersPage',
)

export const ConsommationsPage = lazyPage(
  () => import('@/pages/client/consommations'),
  'ConsommationsPage',
)

// export const FidelitePage = lazyPage(() => import('@/pages/client/fidelite'), 'FidelitePage')

export const IncidentsPage = lazyPage(
  () => import('@/pages/client/incidents'),
  'IncidentsPage',
)
export const IncidentDetailsPage = lazyPage(
  () => import('@/pages/client/incidents'),
  'IncidentDetailsPage',
)

export const StationsListPage = lazyPage(
  () => import('@/pages/client/stations'),
  'StationsListPage',
)
export const PaiementsPage = lazyPage(() => import('@/pages/client/paiement'), 'PaiementsPage')
export const PaymentCreatePage = PaiementsPage

// -----------------------------------------------------------------------------
// Account pages — pages/profile/* and pages/account/*
// -----------------------------------------------------------------------------
export const ProfilePage = lazyPage(() => import('@/pages/profile'), 'ProfilePage')
export const SettingsPage = lazyPage(() => import('@/pages/account/settings'), 'SettingsPage')
