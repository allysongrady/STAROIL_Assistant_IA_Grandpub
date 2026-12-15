// Registre typé des modules de l'espace client.
//
// C'est la **seule** description d'un module : libellé i18n, icône, chemins par
// variante d'espace, types de client autorisés, rôles fonctionnels autorisés et
// variations de comportement entre `entreprise` et `particulier`.
//
// Règles :
//   - les pages ne contiennent plus de chemin en dur : elles lisent le registre
//     via `useClientPaths()` ;
//   - les permissions du front sont indicatives : le backend reste l'autorité ;
//   - les variations réelles (action principale, périmètre, pièces jointes)
//     passent par `variations`, jamais par une copie de page.
import {
  ArrowLeftRight,
  Bell,
  CarFront,
  CreditCard,
  Fuel,
  Gift,
  LayoutDashboard,
  MapPin,
  MessageSquareWarning,
  ReceiptText,
  Settings,
  ShoppingCart,
  Truck,
  User,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import type { ClientRole } from '@/lib/clientRoles'
import type { ClientSpace } from '@/navigation/types'
import { ROUTE_PATHS, type RoutePath } from '@/routes/routes'
import type { AccountType } from '@/types'

const { entreprise, gestionnaireFlotte, directeurFinancier, particulier, account } =
  ROUTE_PATHS.client

/**
 * Variante d'URL d'un espace client.
 *
 * `entreprise` et `particulier` viennent du type de client ; les deux autres
 * variantes sont les sous-espaces d'un compte entreprise, pilotés par le rôle
 * fonctionnel (groupe Django). Chaque variante conserve son préfixe d'URL.
 */
export type ClientVariant =
  | ClientSpace
  | 'gestionnaireFlotte'
  | 'directeurFinancier'

export type ClientModuleId =
  | 'dashboard'
  | 'transactions'
  | 'commandes'
  | 'supports'
  | 'flotte'
  | 'fidelite'
  | 'incidents'
  | 'notifications'
  | 'historique'
  | 'justificatifs'
  | 'utilisateurs'
  | 'consommations'
  | 'stations'
  | 'paiement'
  | 'flotteTickets'
  | 'profil'
  | 'parametres'

/** Qui peut ouvrir le module (le type de client est porté par `allowedTypes`). */
export interface ClientModuleAccess {
  /** Le compte administrateur (aucun groupe fonctionnel) y a accès. */
  admin: boolean
  /** Rôles fonctionnels autorisés. `[]` = personne hormis l'admin. */
  roles: readonly ClientRole[]
}

/** Différences assumées entre types de client, appliquées par les pages. */
export interface ClientModuleVariation {
  /** Clé i18n du sous-titre de page (sinon le texte par défaut du module). */
  subtitleKey?: string
  /** Action principale du module, résolue par la page. */
  primaryAction?: 'nouvelle-commande' | 'paiement'
  /** La liste est restreinte au client connecté (`?client=ID`). */
  scopeToClient?: boolean
  /** Route de détail associée au module. */
  detailPath?: RoutePath
  /** Drapeaux fins consommés par les pages (colonnes, pièces jointes, etc.). */
  features?: Readonly<Record<string, boolean>>
}

export interface ClientModule {
  id: ClientModuleId
  /** Clé i18n par défaut. */
  labelKey: string
  /**
   * Dossier source du module, relatif à `src/pages/client`.
   * Tous les profils partagent le même dossier : les variantes d'interface
   * sont des composants internes, jamais des arborescences séparées.
   */
  folder: string
  /** Surcharge du libellé pour un espace donné (ex. « Accueil » vs « Tableau de bord »). */
  labelKeys?: Partial<Record<ClientSpace, string>>
  icon: LucideIcon
  /** Chemin de liste par variante d'espace ; absent = module indisponible. */
  paths: Partial<Record<ClientVariant, RoutePath>>
  allowedTypes: readonly AccountType[]
  access: ClientModuleAccess
  variations?: Partial<Record<ClientVariant, ClientModuleVariation>>
}

export const CLIENT_MODULES: readonly ClientModule[] = [
  {
    id: 'dashboard',
    folder: 'dashboard',
    labelKey: 'clientNav.entreprise.dashboard',
    labelKeys: { particulier: 'clientNav.particulier.accueil' },
    icon: LayoutDashboard,
    paths: {
      entreprise: entreprise.dashboard,
      gestionnaireFlotte: gestionnaireFlotte.dashboard,
      directeurFinancier: directeurFinancier.dashboard,
      particulier: particulier.dashboard,
    },
    allowedTypes: ['entreprise', 'particulier'],
    access: { admin: true, roles: ['fleetManager', 'financeDirector'] },
  },
  {
    id: 'transactions',
    folder: 'transactions',
    labelKey: 'clientNav.entreprise.transactions',
    labelKeys: { particulier: 'clientNav.particulier.transactions' },
    icon: ArrowLeftRight,
    paths: {
      entreprise: entreprise.transactions,
      directeurFinancier: directeurFinancier.transactions,
      particulier: particulier.transactions,
    },
    allowedTypes: ['entreprise', 'particulier'],
    access: { admin: true, roles: ['financeDirector'] },
    variations: {
      entreprise: {
        primaryAction: 'nouvelle-commande',
        detailPath: entreprise.transactionDetail,
      },
      directeurFinancier: {
        primaryAction: 'nouvelle-commande',
      },
      particulier: {
        primaryAction: 'paiement',
        detailPath: particulier.transactionDetail,
      },
    },
  },
  {
    id: 'commandes',
    folder: 'commandes',
    labelKey: 'clientNav.entreprise.commande',
    labelKeys: { particulier: 'clientNav.particulier.commande' },
    icon: ShoppingCart,
    paths: {
      entreprise: entreprise.commandes,
      gestionnaireFlotte: gestionnaireFlotte.commandes,
      directeurFinancier: directeurFinancier.commandes,
      particulier: particulier.commandes,
    },
    allowedTypes: ['entreprise', 'particulier'],
    access: { admin: true, roles: ['fleetManager', 'financeDirector'] },
    variations: {
      entreprise: { detailPath: entreprise.commandeDetail },
      gestionnaireFlotte: { detailPath: gestionnaireFlotte.commandeDetail },
      directeurFinancier: { detailPath: directeurFinancier.commandeDetail },
      particulier: { detailPath: particulier.commandeDetail, scopeToClient: true },
    },
  },
  {
    id: 'supports',
    folder: 'supports',
    labelKey: 'clientNav.entreprise.supports',
    icon: CreditCard,
    paths: {
      entreprise: entreprise.supports,
      gestionnaireFlotte: gestionnaireFlotte.supports,
      particulier: particulier.supports,
    },
    allowedTypes: ['entreprise', 'particulier'],
    access: { admin: true, roles: ['fleetManager'] },
    variations: {
      particulier: { scopeToClient: true },
    },
  },
  {
    id: 'flotte',
    folder: 'flotte',
    labelKey: 'clientNav.entreprise.flotte',
    labelKeys: { particulier: 'clientNav.particulier.flotte' },
    icon: Truck,
    paths: {
      entreprise: entreprise.flotte,
      gestionnaireFlotte: gestionnaireFlotte.flotte,
      particulier: particulier.flotte,
    },
    allowedTypes: ['entreprise', 'particulier'],
    access: { admin: true, roles: ['fleetManager'] },
    variations: {
      // Parc complet côté entreprise, véhicules + tickets côté particulier.
      entreprise: { features: { drivers: true, assignments: true, profiles: true } },
      gestionnaireFlotte: {
        features: { drivers: true, assignments: true, profiles: true },
      },
      particulier: { features: { tickets: true } },
    },
  },
  {
    id: 'fidelite',
    folder: 'fidelite',
    labelKey: 'clientNav.entreprise.fidelite',
    labelKeys: { particulier: 'clientNav.particulier.fidelite' },
    icon: Gift,
    paths: {
      entreprise: entreprise.fidelite,
      directeurFinancier: directeurFinancier.fidelite,
      particulier: particulier.fidelite,
    },
    allowedTypes: ['entreprise', 'particulier'],
    access: { admin: true, roles: ['financeDirector'] },
  },
  {
    id: 'incidents',
    folder: 'incidents',
    labelKey: 'clientNav.entreprise.incidents',
    labelKeys: { particulier: 'clientNav.particulier.incidents' },
    icon: MessageSquareWarning,
    paths: {
      entreprise: entreprise.incidents,
      gestionnaireFlotte: gestionnaireFlotte.incidents,
      directeurFinancier: directeurFinancier.incidents,
      particulier: particulier.incidents,
    },
    allowedTypes: ['entreprise', 'particulier'],
    access: { admin: true, roles: ['fleetManager', 'financeDirector'] },
    variations: {
      // Le particulier joint des pièces à sa réclamation : règles métier
      // distinctes, pages distinctes (aucune fusion forcée).
      entreprise: { features: { attachments: false } },
      particulier: { features: { attachments: true } },
    },
  },
  {
    id: 'notifications',
    folder: 'notifications',
    labelKey: 'clientNav.entreprise.notifications',
    labelKeys: { particulier: 'clientNav.particulier.notifications' },
    icon: Bell,
    paths: {
      entreprise: entreprise.notifications,
      gestionnaireFlotte: gestionnaireFlotte.notifications,
      directeurFinancier: directeurFinancier.notifications,
      particulier: particulier.notifications,
    },
    allowedTypes: ['entreprise', 'particulier'],
    access: { admin: true, roles: ['fleetManager', 'financeDirector'] },
    variations: {
      entreprise: { detailPath: entreprise.notificationDetail },
      gestionnaireFlotte: { detailPath: gestionnaireFlotte.notificationDetail },
      directeurFinancier: { detailPath: directeurFinancier.notificationDetail },
      particulier: { detailPath: particulier.notificationDetail },
    },
  },
  {
    // Historique des transactions : accessible au directeur financier par URL
    // uniquement (absent de sa sidebar, comme avant la refonte).
    id: 'historique',
    folder: 'historique',
    labelKey: 'clientNav.entreprise.historique',
    labelKeys: { particulier: 'clientNav.particulier.historique' },
    icon: ReceiptText,
    paths: {
      entreprise: entreprise.historique,
      directeurFinancier: directeurFinancier.historique,
      particulier: particulier.historique,
    },
    allowedTypes: ['entreprise', 'particulier'],
    access: { admin: true, roles: ['financeDirector'] },
    variations: {
      particulier: { detailPath: particulier.historiqueDetail },
    },
  },
  {
    id: 'justificatifs',
    folder: 'historique',
    labelKey: 'clientNav.entreprise.historique',
    icon: ReceiptText,
    paths: {
      entreprise: entreprise.historiqueJustificatifs,
      directeurFinancier: directeurFinancier.historiqueJustificatifs,
    },
    allowedTypes: ['entreprise'],
    access: { admin: true, roles: ['financeDirector'] },
  },
  {
    id: 'utilisateurs',
    folder: 'utilisateurs',
    labelKey: 'clientNav.entreprise.utilisateurs',
    icon: Users,
    paths: { entreprise: entreprise.autorisations },
    allowedTypes: ['entreprise'],
    access: { admin: true, roles: [] },
  },
  {
    // Route héritée : conservée à l'identique, non exposée (comportement
    // inchangé : la garde la refuse, comme avant).
    id: 'consommations',
    folder: 'consommations',
    labelKey: 'clientNav.entreprise.consommations',
    icon: Fuel,
    paths: { entreprise: entreprise.consommations },
    allowedTypes: ['entreprise'],
    access: { admin: false, roles: [] },
  },
  {
    id: 'stations',
    folder: 'stations',
    labelKey: 'clientNav.particulier.stations',
    icon: MapPin,
    paths: { particulier: particulier.stations },
    allowedTypes: ['particulier'],
    access: { admin: false, roles: [] },
  },
  {
    id: 'paiement',
    folder: 'paiement',
    labelKey: 'clientNav.entreprise.paiement',
    icon: Wallet,
    paths: {
      entreprise: entreprise.paiement,
      gestionnaireFlotte: gestionnaireFlotte.paiement,
      directeurFinancier: directeurFinancier.paiement,
      particulier: particulier.paiement,
    },
    allowedTypes: ['entreprise', 'particulier'],
    access: { admin: true, roles: ['fleetManager', 'financeDirector'] },
  },
  {
    id: 'flotteTickets',
    folder: 'flotte',
    labelKey: 'clientNav.particulier.flotte',
    icon: CarFront,
    paths: { particulier: particulier.flotteTickets },
    allowedTypes: ['particulier'],
    access: { admin: false, roles: [] },
  },
  {
    id: 'profil',
    folder: '../profile',
    labelKey: 'clientNav.account.profile',
    icon: User,
    paths: { entreprise: account.profile, particulier: account.profile },
    allowedTypes: ['entreprise', 'particulier'],
    access: { admin: true, roles: ['fleetManager', 'financeDirector', 'conductor'] },
  },
  {
    id: 'parametres',
    folder: '../account/settings',
    labelKey: 'clientNav.account.settings',
    icon: Settings,
    paths: { entreprise: account.security, particulier: account.security },
    allowedTypes: ['entreprise', 'particulier'],
    access: { admin: true, roles: ['fleetManager', 'financeDirector'] },
  },
]

const MODULES_BY_ID = new Map<ClientModuleId, ClientModule>(
  CLIENT_MODULES.map((module) => [module.id, module]),
)

export function getClientModule(id: ClientModuleId): ClientModule {
  const module = MODULES_BY_ID.get(id)
  if (!module) throw new Error(`Unknown client module: ${id}`)
  return module
}

/** Variante d'URL correspondant à l'espace et au rôle fonctionnel. */
export function resolveClientVariant(
  space: ClientSpace,
  role: ClientRole | null,
): ClientVariant {
  if (space === 'particulier') return 'particulier'
  if (role === 'fleetManager') return 'gestionnaireFlotte'
  if (role === 'financeDirector') return 'directeurFinancier'
  return 'entreprise'
}

/** Chemin du module pour une variante donnée, ou `undefined` s'il n'existe pas. */
export function getModulePath(
  id: ClientModuleId,
  variant: ClientVariant,
): RoutePath | undefined {
  return getClientModule(id).paths[variant]
}

/** Libellé i18n du module pour un type de client donné. */
export function getModuleLabelKey(module: ClientModule, space: ClientSpace): string {
  return module.labelKeys?.[space] ?? module.labelKey
}

/** Variation de comportement du module pour une variante d'espace. */
export function getModuleVariation(
  id: ClientModuleId,
  variant: ClientVariant,
): ClientModuleVariation {
  return getClientModule(id).variations?.[variant] ?? {}
}
