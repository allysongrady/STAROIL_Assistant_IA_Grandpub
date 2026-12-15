// Root router: maps URL paths to page components with layout and auth guards.
//
// Three independent trees:
//   /                    public site            -> PublicLayout  + PublicRoute
//   /auth/*              authentication         -> AuthLayout    + GuestRoute
//   /client/*            authenticated area     -> ClientLayout + space guards
//     /client/entreprise  F2 enterprise space  -> EnterpriseRoute
//     /client/particulier F4 individual space  -> ParticulierRoute
//     /client/compte      shared account pages -> ProtectedRoute
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { RouteErrorBoundary } from '@/components/common'
import { AuthLayout, ClientLayout, PublicLayout } from '@/layouts'
import { getAllClientNavigationItems, PUBLIC_NAVIGATION_ITEMS } from '@/navigation'
import {
  ClientSpaceRedirect,
  EnterpriseRoute,
  DirecteurFinancierRoute,
  GestionnaireFlotteRoute,
  GuestRoute,
  ParticulierRoute,
  ProtectedRoute,
  PublicRoute,
} from './guards'
import {
  ProfilePage,
  SettingsPage,
  AboutPage,
  IncidentDetailsPage,
  IncidentsPage,
  CommandesPage,
  ConsommationsPage,
  ContactPage,
  DashboardPage,
  EmailVerificationPage,
  // FidelitePage,
  FlottePage,
  ForgotPasswordPage,
  HomePage,
  HistoriquePage,
  LoginPage,
  NewsPage,
  NewsArticleDetailPage,
  NotificationsPage,
  NotFoundPage,
  OrderCommandesPage,
  OtpVerifyPage,
  ParticulierSupportsPage,
  PaiementsPage,
  RegisterPage,
  ResetPasswordPage,
  StationsListPage,
  StationsPage,
  SupportRechargePage,
  SupportTransferPage,
  SupportsPage,
  TransactionsPage,
  UsersPage,
  OffersPage,
} from './lazyPages'
import { ROUTE_PATHS } from './routes'

const { entreprise, gestionnaireFlotte, directeurFinancier, particulier, account } = ROUTE_PATHS.client

const ROUTE_TITLE_ITEMS = [
  ...PUBLIC_NAVIGATION_ITEMS,
  ...getAllClientNavigationItems(),
  { path: ROUTE_PATHS.commandes, labelKey: 'commandes.title' },
  { path: ROUTE_PATHS.auth.login, labelKey: 'auth.login' },
  { path: ROUTE_PATHS.auth.register, labelKey: 'auth.register' },
  { path: ROUTE_PATHS.auth.verifyEmail, labelKey: 'register.verifyTitle' },
  { path: ROUTE_PATHS.auth.otpVerify, labelKey: 'auth.otpVerify' },
  { path: ROUTE_PATHS.auth.forgotPassword, labelKey: 'auth.forgotPassword' },
  { path: ROUTE_PATHS.auth.resetPassword, labelKey: 'auth.resetPassword' },
].sort((a, b) => b.path.length - a.path.length)


function RouteTitle() {
  const { pathname } = useLocation()
  const { t, i18n } = useTranslation()
  const route = ROUTE_TITLE_ITEMS.find(({ path }) =>
    path === ROUTE_PATHS.home
      ? pathname === path
      : pathname === path || pathname.startsWith(`${path}/`),
  )
  const titleKey = route?.labelKey ?? 'notFound.title'

  useEffect(() => {
    document.title = `${t('app.name')} - ${t(titleKey)}`
  }, [i18n.resolvedLanguage, pathname, t, titleKey])

  return null
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <RouteTitle />
      <RouteErrorBoundary>
        <Routes>
          {/* Public site — pages/public/* */}
          <Route element={<PublicRoute><PublicLayout /></PublicRoute>}>
            <Route path={ROUTE_PATHS.home} element={<HomePage />} />
            <Route path={ROUTE_PATHS.about} element={<AboutPage />} />
            <Route path={ROUTE_PATHS.offres} element={<OffersPage />} />
            {/* Anciennes URLs fusionnées : redirection permanente vers /offres */}
            <Route path="/services" element={<Navigate to={ROUTE_PATHS.offres} replace />} />
            <Route path="/products" element={<Navigate to={ROUTE_PATHS.offres} replace />} />
            <Route path={ROUTE_PATHS.stations} element={<StationsPage />} />
            <Route path={ROUTE_PATHS.news} element={<NewsPage />} />
            <Route path={`${ROUTE_PATHS.news}/:id`} element={<NewsArticleDetailPage />} />
            <Route path={ROUTE_PATHS.contact} element={<ContactPage />} />
            <Route path={ROUTE_PATHS.notFound} element={<NotFoundPage />} />
          </Route>

            {/* Authentication — every guest screen shares the split layout */}
            <Route element={<GuestRoute><AuthLayout /></GuestRoute>}>
              <Route path={ROUTE_PATHS.auth.login} element={<LoginPage />} />
              <Route path={ROUTE_PATHS.auth.register} element={<RegisterPage />} />
              <Route
                path={ROUTE_PATHS.auth.verifyEmail}
                element={<EmailVerificationPage />}
              />
              <Route path={ROUTE_PATHS.auth.otpVerify} element={<OtpVerifyPage />} />
              <Route
                path={ROUTE_PATHS.auth.forgotPassword}
                element={<ForgotPasswordPage />}
              />
              <Route
                path={ROUTE_PATHS.auth.resetPassword}
                element={<ResetPasswordPage />}
              />
            </Route>

          {/* Authenticated area — shared shell for both client spaces */}
          <Route element={<ProtectedRoute><ClientLayout /></ProtectedRoute>}>
            <Route path={ROUTE_PATHS.client.root} element={<ClientSpaceRedirect />} />
            <Route path={ROUTE_PATHS.commandes} element={<OrderCommandesPage />} />

            {/* F2 — enterprise client space */}
            <Route element={<EnterpriseRoute />}>
              <Route path={entreprise.root} element={<ClientSpaceRedirect />} />
              <Route path={entreprise.dashboard} element={<DashboardPage />} />
              <Route path={entreprise.flotte} element={<FlottePage />} />
              <Route
                path={entreprise.flotteVehicules}
                element={<Navigate to={`${entreprise.flotte}?tab=vehicules`} replace />}
              />
              <Route
                path={entreprise.flotteConducteurs}
                element={<Navigate to={`${entreprise.flotte}?tab=conducteurs`} replace />}
              />
              <Route
                path={entreprise.flotteAffectations}
                element={<Navigate to={`${entreprise.flotte}?tab=affectations`} replace />}
              />
              <Route
                path={entreprise.flotteProfils}
                element={<Navigate to={`${entreprise.flotte}?tab=profils`} replace />}
              />
              <Route
                path={entreprise.autorisations}
                element={<UsersPage />}
              />
              <Route path={entreprise.supports} element={<SupportsPage />} />
              <Route
                path={`${entreprise.supports}/recharge`}
                element={<SupportRechargePage />}
              />
              <Route
                path={`${entreprise.supports}/transfert`}
                element={<SupportTransferPage />}
              />
              <Route path={entreprise.commandes} element={<CommandesPage />} />
              <Route path={entreprise.paiement} element={<PaiementsPage />} />
              <Route path={entreprise.consommations} element={<ConsommationsPage />} />
              <Route
                path={entreprise.transactions}
                element={<TransactionsPage />}
              />
              <Route
                path={entreprise.historique}
                element={<HistoriquePage />}
              />
              <Route
                path={`${entreprise.historique}/:id`}
                element={<HistoriquePage />}
              />
              <Route
                path={entreprise.historiqueJustificatifs}
                element={<HistoriquePage />}
              />
              {/* <Route path={entreprise.fidelite} element={<FidelitePage />} /> */}
              <Route path={entreprise.incidents} element={<IncidentsPage />} />
              <Route
                path={`${entreprise.incidents}/:id`}
                element={<IncidentDetailsPage />}
              />
              <Route
                path={entreprise.notifications}
                element={<NotificationsPage />}
              />
            </Route>

            {/* Fleet manager — enterprise pages in the manager's own URL space. */}
            <Route element={<GestionnaireFlotteRoute />}>
              <Route path={gestionnaireFlotte.root} element={<Navigate to={gestionnaireFlotte.dashboard} replace />} />
              <Route path={gestionnaireFlotte.dashboard} element={<DashboardPage />} />
              <Route path={gestionnaireFlotte.commandes} element={<CommandesPage />} />
              <Route path={gestionnaireFlotte.paiement} element={<PaiementsPage />} />
              <Route path={gestionnaireFlotte.supports} element={<SupportsPage />} />
              <Route path={`${gestionnaireFlotte.supports}/recharge`} element={<SupportRechargePage />} />
              <Route path={`${gestionnaireFlotte.supports}/transfert`} element={<SupportTransferPage />} />
              <Route path={gestionnaireFlotte.flotte} element={<FlottePage />} />
              <Route path={gestionnaireFlotte.flotteVehicules} element={<Navigate to={`${gestionnaireFlotte.flotte}?tab=vehicules`} replace />} />
              <Route path={gestionnaireFlotte.flotteConducteurs} element={<Navigate to={`${gestionnaireFlotte.flotte}?tab=conducteurs`} replace />} />
              <Route path={gestionnaireFlotte.flotteAffectations} element={<Navigate to={`${gestionnaireFlotte.flotte}?tab=affectations`} replace />} />
              <Route path={gestionnaireFlotte.flotteProfils} element={<Navigate to={`${gestionnaireFlotte.flotte}?tab=profils`} replace />} />
              <Route path={gestionnaireFlotte.incidents} element={<IncidentsPage />} />
              <Route path={`${gestionnaireFlotte.incidents}/:id`} element={<IncidentDetailsPage />} />
              <Route path={gestionnaireFlotte.notifications} element={<NotificationsPage />} />
            </Route>

            {/* Finance director — shared enterprise pages in the finance URL space. */}
            <Route element={<DirecteurFinancierRoute />}>
              <Route path={directeurFinancier.root} element={<Navigate to={directeurFinancier.dashboard} replace />} />
              <Route path={directeurFinancier.dashboard} element={<DashboardPage />} />
              <Route path={directeurFinancier.transactions} element={<TransactionsPage />} />
              <Route path={directeurFinancier.commandes} element={<CommandesPage />} />
              <Route path={directeurFinancier.paiement} element={<PaiementsPage />} />
              {/* <Route path={directeurFinancier.fidelite} element={<FidelitePage />} /> */}
              <Route path={directeurFinancier.incidents} element={<IncidentsPage />} />
              <Route path={`${directeurFinancier.incidents}/:id`} element={<IncidentDetailsPage />} />
              <Route path={directeurFinancier.notifications} element={<NotificationsPage />} />
              <Route path={directeurFinancier.historique} element={<HistoriquePage />} />
              <Route path={`${directeurFinancier.historique}/:id`} element={<HistoriquePage />} />
              <Route path={directeurFinancier.historiqueJustificatifs} element={<HistoriquePage />} />
            </Route>

            {/* F4 — individual client space */}
            <Route element={<ParticulierRoute />}>
              <Route path={particulier.root} element={<ClientSpaceRedirect />} />
              <Route path={particulier.dashboard} element={<DashboardPage />} />
              <Route path={particulier.stations} element={<StationsListPage />} />
              <Route path={particulier.paiement} element={<PaiementsPage />} />
              <Route path={particulier.transactions} element={<TransactionsPage />} />
              <Route path={particulier.commandes} element={<CommandesPage />} />
              <Route path={particulier.supports} element={<ParticulierSupportsPage />} />
              <Route path={particulier.historique} element={<HistoriquePage />} />
              <Route
                path={`${particulier.historique}/:id`}
                element={<HistoriquePage />}
              />
              {/* <Route path={particulier.fidelite} element={<FidelitePage />} /> */}
              <Route path={particulier.incidents} element={<IncidentsPage />} />
              <Route
                path={`${particulier.incidents}/:id`}
                element={<IncidentDetailsPage />}
              />
              <Route
                path={particulier.notifications}
                element={<NotificationsPage />}
              />
              <Route path={particulier.flotte} element={<FlottePage />} />
              <Route
                path={particulier.flotteVehicules}
                element={<Navigate to={`${particulier.flotte}?tab=vehicules`} replace />}
              />
              <Route
                path={particulier.flotteTickets}
                element={<Navigate to={`${particulier.flotte}?tab=tickets`} replace />}
              />
            </Route>

            {/* Shared account pages — reachable from both client spaces */}
            <Route element={<ProtectedRoute />}>
              <Route path={account.root} element={<ClientSpaceRedirect />} />
              <Route path={account.profile} element={<ProfilePage />} />
              <Route path={account.security} element={<SettingsPage />} />
            </Route>
          </Route>
      </Routes>
      </RouteErrorBoundary>
    </BrowserRouter>
  )
}
