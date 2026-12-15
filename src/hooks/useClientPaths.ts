// Chemins de l'espace client courant, dérivés du registre des modules.
//
// Aucune page ne doit écrire un chemin `/client/...` en dur : elle appelle
// `useClientPaths()` et reçoit les URLs de la variante active
// (entreprise, gestionnaire de flotte, directeur financier, particulier).
//
// Les URLs existantes sont conservées : le registre ne fait que sélectionner
// le bon préfixe dans `ROUTE_PATHS`.
import {
  getClientModule,
  getModuleLabelKey,
  getModulePath,
  getModuleVariation,
  resolveClientVariant,
  type ClientModuleId,
  type ClientModuleVariation,
  type ClientVariant,
} from '@/config/clientModules'
import { ROUTE_PATHS } from '@/routes/routes'
import { useEnterpriseRole } from './useMenu'
import { useClientSpace } from './useClientSpace'
import { useClientType } from './useClientType'
import type { AccountType } from '@/types'

const { entreprise, gestionnaireFlotte, directeurFinancier, particulier, account } =
  ROUTE_PATHS.client

export interface ClientPaths {
  /** Espace client (`null` hors espace client). */
  space: AccountType | null
  /** Type de client de la session. */
  type: AccountType
  /** Variante d'URL active. */
  variant: ClientVariant
  /** Rôle fonctionnel résolu (`null` = compte administrateur). */
  role: ReturnType<typeof useEnterpriseRole>['role']
  /** Le rôle fonctionnel est encore en cours de résolution. */
  isRoleResolving: boolean

  /** Racine de l'espace courant. */
  root: string
  /** Tableau de bord / accueil. */
  dashboard: string
  transactions?: string
  transactionDetail?: string
  commandes?: string
  commandeDetail?: string
  historique?: string
  historiqueDetail?: string
  reclamations?: string
  supports?: string
  flotte?: string
  flotteVehicules?: string
  flotteConducteurs?: string
  flotteAffectations?: string
  flotteProfils?: string
  flotteTickets?: string
  autorisations?: string
  incidents?: string
  notifications?: string
  fidelite?: string
  stations?: string
  paiement?: string
  profile: string
  settings: string

  /** Chemin d'un module pour la variante courante. */
  modulePath: (id: ClientModuleId) => string | undefined
  /** Variations configurées pour le type de client courant. */
  moduleVariation: (id: ClientModuleId) => ClientModuleVariation
  /** Libellé i18n d'un module pour le type de client courant. */
  moduleLabel: (id: ClientModuleId) => string
}

/** Chemins de l'espace client courant (sélectionnés par type + rôle). */
export function useClientPaths(): ClientPaths {
  const space = useClientSpace()
  const type = useClientType() ?? 'entreprise'
  const { role, isLoading } = useEnterpriseRole()
  const variant = resolveClientVariant(type, role)

  const modulePath = (id: ClientModuleId) => getModulePath(id, variant)
  const moduleVariation = (id: ClientModuleId) => getModuleVariation(id, variant)
  const moduleLabel = (id: ClientModuleId) => getModuleLabelKey(getClientModule(id), type)

  const flotteVehicules =
    variant === 'particulier'
      ? particulier.flotteVehicules
      : variant === 'gestionnaireFlotte'
        ? gestionnaireFlotte.flotteVehicules
        : variant === 'directeurFinancier'
          ? undefined
          : entreprise.flotteVehicules

  return {
    space,
    type,
    variant,
    role,
    isRoleResolving: isLoading,

    root:
      variant === 'particulier'
        ? particulier.root
        : variant === 'gestionnaireFlotte'
          ? gestionnaireFlotte.root
          : variant === 'directeurFinancier'
            ? directeurFinancier.root
            : entreprise.root,

    dashboard: modulePath('dashboard') ?? entreprise.dashboard,
    transactions: modulePath('transactions'),
    transactionDetail: variant === 'particulier' ? particulier.transactionDetail : entreprise.transactionDetail,
    commandes: modulePath('commandes'),
    commandeDetail: variant === 'particulier' ? particulier.commandeDetail : variant === 'gestionnaireFlotte' ? gestionnaireFlotte.commandeDetail : variant === 'directeurFinancier' ? directeurFinancier.commandeDetail : entreprise.commandeDetail,
    historique: modulePath('historique'),
    historiqueDetail: variant === 'particulier' ? particulier.historiqueDetail : variant === 'directeurFinancier' ? directeurFinancier.historiqueDetail : entreprise.historiqueDetail,
    incidents: modulePath('incidents'),
    reclamations: modulePath('incidents'),
    supports: modulePath('supports'),
    flotte: modulePath('flotte'),
    flotteVehicules,
    flotteConducteurs:
      variant === 'particulier'
        ? undefined
        : variant === 'gestionnaireFlotte'
          ? gestionnaireFlotte.flotteConducteurs
          : variant === 'directeurFinancier'
            ? undefined
            : entreprise.flotteConducteurs,
    flotteAffectations:
      variant === 'particulier'
        ? undefined
        : variant === 'gestionnaireFlotte'
          ? gestionnaireFlotte.flotteAffectations
          : variant === 'directeurFinancier'
            ? undefined
            : entreprise.flotteAffectations,
    flotteProfils:
      variant === 'particulier'
        ? undefined
        : variant === 'gestionnaireFlotte'
          ? gestionnaireFlotte.flotteProfils
          : variant === 'directeurFinancier'
            ? undefined
            : entreprise.flotteProfils,
    flotteTickets: modulePath('flotteTickets'),
    autorisations: modulePath('utilisateurs'),
    notifications: modulePath('notifications'),
    fidelite: modulePath('fidelite'),
    stations: modulePath('stations'),
    paiement: modulePath('paiement'),
    profile: modulePath('profil') ?? account.profile,
    settings: modulePath('parametres') ?? account.security,

    modulePath,
    moduleVariation,
    moduleLabel,
  }
}
