// Barrel file: all application pages, grouped by space.
//
// `pages/public/*`   public site (visitors)
// `pages/auth/*`     authentication
// `pages/client/*`   authenticated client area, all profiles
// `pages/account/*`  shared account pages
//
// Toutes les pages client (entreprise, gestionnaire de flotte, directeur
// financier, particulier) vivent dans `pages/client/*`, organisées par module.
export { AboutPage } from './public/about'
export { ContactPage } from './public/contact'
export { HomePage } from './public/home'
export { NewsPage } from './public/news'
export { NotFoundPage } from './public/not-found'
export { OffersPage } from './public/offres'
export { StationsPage } from './public/stations'

export { ForgotPasswordPage } from './auth/forgot-password'
export { EmailVerificationPage } from './auth/email-verification'
export { LoginPage } from './auth/login'
export { OtpVerifyPage } from './auth/otp-verify'
export { RegisterPage } from './auth/register'
export { ResetPasswordPage } from './auth/reset-password'

export { DashboardPage } from './client/dashboard'
export { FlottePage } from './client/flotte'
export { EnterpriseUsersPage, UserDetailPage } from './client/utilisateurs'
export { ClientSupportsPage, EnterpriseSupportsPage } from './client/supports'
export { SupportRechargePage } from './client/supports'
export { SupportTransferPage } from './client/supports'
export { ConsommationsPage } from './client/consommations'
export { HistoriquePage, ReceiptsPage } from './client/historique'
export { IncidentsPage, IncidentDetailsPage } from './client/incidents'
export { NotificationsPage } from './client/notifications'
export { StationsListPage } from './client/stations'
export { PaiementsPage, PaymentCreatePage } from './client/paiement'
export { FidelitePage } from './client/fidelite'

export { ProfilePage } from './profile'
export { SettingsPage } from './account/settings'
