// Route path constants for the whole application.
//
// Public, authenticated, enterprise and individual pages share the layouts
// appropriate to their access rules:
//   - `/`                      public site (visitors, no session required)
//   - `/auth/*`                 authentication (guest only)
//   - `/client/*`               authenticated area, split in several client spaces
//     - `/client/entreprise/*`        F2 — enterprise client (full access)
//     - `/client/gestionnaire-flotte/*`  enterprise sub-user, group "gestionnaire_flotte"
//     - `/client/directeur-financier/*`  enterprise sub-user, group "directeur_financier"
//     - `/client/particulier/*`       F4 — individual customers
//     - `/client/compte/*`            shared account pages (profile, security)
//
// The sub-user spaces only own their routes and shell (layout + sidebar):
// the pages themselves are the same components as the enterprise space.
export const ROUTE_PATHS = {
  home: '/',
  about: '/about',
  offres: '/offres',
  stations: '/stations',
  news: '/news',
  contact: '/contact',
  commandes: '/commandes',
  notFound: '*',
  auth: {
    login: '/auth/login',
    register: '/auth/inscription',
    verifyEmail: '/auth/verifier-email',
    otpVerify: '/auth/verification',
    forgotPassword: '/auth/mot-de-passe-oublie',
    resetPassword: '/auth/reinitialisation',
  },
  client: {
    root: '/client',
    entreprise: {
      root: '/client/entreprise',
      dashboard: '/client/entreprise/dashboard',
      flotte: '/client/entreprise/flotte',
      flotteVehicules: '/client/entreprise/flotte/vehicules',
      flotteConducteurs: '/client/entreprise/flotte/conducteurs',
      flotteAffectations: '/client/entreprise/flotte/affectations',
      flotteProfils: '/client/entreprise/flotte/profils',
      supports: '/client/entreprise/supports',
      commandes: '/client/entreprise/commandes',
      paiement: '/client/entreprise/paiement',
      consommations: '/client/entreprise/consummations',
      transactions: '/client/entreprise/transactions',
      historique: '/client/entreprise/historique',
      historiqueDetail: '/client/entreprise/historique/:id',
      transactionDetail: '/client/entreprise/transactions/:id',
      commandeDetail: '/client/entreprise/commandes/:id',
      notificationDetail: '/client/entreprise/notifications/:id',
      historiqueJustificatifs: '/client/entreprise/historique/justificatifs',
      fidelite: '/client/entreprise/fidelite',
      // reclamations: '/client/entreprise/incidents',
      incidents: '/client/entreprise/incidents',
      notifications: '/client/entreprise/notifications',
      autorisations: '/client/entreprise/flotte/autorisations',
    },
    // Group "gestionnaire_flotte"
    // Menu: Tableau de bord, Commandes, Supports, Flotte, Incidents,
    //       Notifications, Mon compte
    gestionnaireFlotte: {
      root: '/client/gestionnaire-flotte',
      dashboard: '/client/gestionnaire-flotte/dashboard',
      commandes: '/client/gestionnaire-flotte/commandes',
      paiement: '/client/gestionnaire-flotte/paiement',
      supports: '/client/gestionnaire-flotte/supports',
      flotte: '/client/gestionnaire-flotte/flotte',
      flotteVehicules: '/client/gestionnaire-flotte/flotte/vehicules',
      flotteConducteurs: '/client/gestionnaire-flotte/flotte/conducteurs',
      flotteAffectations: '/client/gestionnaire-flotte/flotte/affectations',
      flotteProfils: '/client/gestionnaire-flotte/flotte/profils',
      autorisations: '/client/gestionnaire-flotte/flotte/autorisations',
      incidents: '/client/gestionnaire-flotte/incidents',
      notifications: '/client/gestionnaire-flotte/notifications',
      notificationDetail: '/client/gestionnaire-flotte/notifications/:id',
      commandeDetail: '/client/gestionnaire-flotte/commandes/:id',
    },
    // Group "directeur_financier"
    // Menu: Tableau de bord, Transactions, Commandes, Fidélité, Incidents,
    //       Notifications, Historique, Mon compte
    directeurFinancier: {
      root: '/client/directeur-financier',
      dashboard: '/client/directeur-financier/dashboard',
      transactions: '/client/directeur-financier/transactions',
      commandes: '/client/directeur-financier/commandes',
      paiement: '/client/directeur-financier/paiement',
      fidelite: '/client/directeur-financier/fidelite',
      commandeDetail: '/client/directeur-financier/commandes/:id',
      notificationDetail: '/client/directeur-financier/notifications/:id',
      // reclamations: '/client/directeur-financier/incidents',
      incidents: '/client/directeur-financier/incidents',
      notifications: '/client/directeur-financier/notifications',
      historique: '/client/directeur-financier/historique',
      historiqueDetail: '/client/directeur-financier/historique/:id',
      historiqueJustificatifs: '/client/directeur-financier/historique/justificatifs',
    },
    particulier: {
      root: '/client/particulier',
      dashboard: '/client/particulier/dashboard',
      stations: '/client/particulier/stations',
      paiement: '/client/particulier/paiement',
      transactions: '/client/particulier/transactions',
      commandes: '/client/particulier/commandes',
      supports: '/client/particulier/supports',
      historique: '/client/particulier/historique',
      fidelite: '/client/particulier/fidelite',
      transactionDetail: '/client/particulier/transactions/:id',
      commandeDetail: '/client/particulier/commandes/:id',
      notificationDetail: '/client/particulier/notifications/:id',
      historiqueDetail: '/client/particulier/historique/:id',
      // incidents: '/client/particulier/incidents',
      incidents: '/client/particulier/incidents',
      notifications: '/client/particulier/notifications',
      flotte: '/client/particulier/flotte',
      flotteVehicules: '/client/particulier/flotte/vehicules',
      flotteTickets: '/client/particulier/flotte/tickets',
    },
    account: {
      root: '/client/compte',
      profile: '/client/compte/profil',
      security: '/client/compte/securite',
    },
  },
} as const

type PathValue<T> = T extends string
  ? T
  : { [K in keyof T]: PathValue<T[K]> }[keyof T]

export type RoutePath = PathValue<typeof ROUTE_PATHS>
