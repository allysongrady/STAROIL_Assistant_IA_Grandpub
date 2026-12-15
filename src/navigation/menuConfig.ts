// Menu unique de l'espace client (F2 + F4).
//
// Chaque entrée référence un module du registre (`src/config/clientModules.ts`)
// d'où viennent le chemin, l'icône, le libellé et les permissions. Les sections
// décrivent **où** l'entrée apparaît ; le registre décrit **qui** peut l'ouvrir.
//
// `filterMenu()` applique `canAccess()` (helper partagé avec la garde de
// routes) ; `filterVisibleMenu()` retire en plus les entrées techniques
// (`hidden`) qui doivent rester accessibles par URL mais pas affichées.
//
// Règles d'accès (espace entreprise) :
//   - l'administrateur du compte (aucun groupe fonctionnel) conserve le menu de
//     gestion complet (`section-entreprise`) ;
//   - un sous-utilisateur ne voit que la section de son rôle fonctionnel
//     (groupe Django → `ROLE_SECTIONS`), jamais le menu admin par héritage ;
//   - les entrées de compte restent disponibles pour tous.
import type { LucideIcon } from 'lucide-react'
import {
  getClientModule,
  getModuleLabelKey,
  type ClientModuleId,
  type ClientVariant,
} from '@/config/clientModules'
import { canAccess, createClientAccessContext } from '@/lib/access'
import {
  resolveClientRole,
  type ClientRole,
  type ClientRoleUser,
} from '@/lib/clientRoles'
import type { ClientSpace } from '@/navigation/types'
import { ROUTE_PATHS, type RoutePath } from '@/routes/routes'
import type { AccountType } from '@/types'

export interface MenuItem {
  id: string
  /** Module du registre dont dépendent chemin, icône, libellé et permissions. */
  moduleId?: ClientModuleId
  /** Clé i18n du libellé (rendue avec `t(label)`). */
  label: string
  path: RoutePath
  icon?: LucideIcon
  /** Types de compte autorisés — rien d'autre. */
  allowedTypes: AccountType[]
  children?: MenuItem[]
  /** Correspondance exacte plutôt que par préfixe (entrées racines). */
  end?: boolean
  /**
   * Entrée technique : accessible par URL (donc conservée par la garde), mais
   * jamais rendue dans la sidebar. Sert à préserver des routes historiques.
   */
  hidden?: boolean
}

const { entreprise, gestionnaireFlotte, directeurFinancier, particulier, account } =
  ROUTE_PATHS.client

const ENTREPRISE: AccountType[] = ['entreprise']
const PARTICULIER: AccountType[] = ['particulier']
const BOTH: AccountType[] = ['entreprise', 'particulier']

/**
 * Section de sidebar dédiée à un rôle fonctionnel. Un rôle ne voit que sa
 * section (plus la section compte), jamais le menu admin.
 */
const ROLE_SECTIONS: Partial<Record<ClientRole, string>> = {
  fleetManager: 'section-gestionnaire-flotte',
  financeDirector: 'section-directeur-financier',
}

const ROLE_SECTION_IDS: ReadonlySet<string> = new Set(Object.values(ROLE_SECTIONS))

interface ModuleItemOptions {
  id: string
  /** Type de client dont on prend le libellé. */
  space: ClientSpace
  /** Variante d'URL (entreprise, gestionnaire de flotte, …). */
  variant: ClientVariant
  hidden?: boolean
  /** Surcharge du libellé i18n. */
  label?: string
}

/** Construit une entrée de menu à partir du registre des modules. */
function moduleItem(
  moduleId: ClientModuleId,
  { id, space, variant, hidden, label }: ModuleItemOptions,
): MenuItem {
  const module = getClientModule(moduleId)
  const path = module.paths[variant]
  if (!path) {
    throw new Error(
      `Module "${moduleId}" has no path for variant "${variant}" (menu entry "${id}")`,
    )
  }

  return {
    id,
    moduleId,
    label: label ?? getModuleLabelKey(module, space),
    path,
    icon: module.icon,
    allowedTypes: [...module.allowedTypes],
    ...(hidden ? { hidden: true } : {}),
  }
}

/**
 * Le menu complet. Les sections sont les en-têtes de la sidebar ; leurs
 * `children` sont les liens cliquables.
 */
export const MENU: MenuItem[] = [
  {
    id: 'section-entreprise',
    label: 'clientNav.entreprise.section',
    path: entreprise.root,
    allowedTypes: ENTREPRISE,
    children: [
      moduleItem('dashboard', { id: 'ent-dashboard', space: 'entreprise', variant: 'entreprise' }),
      moduleItem('transactions', { id: 'ent-transactions', space: 'entreprise', variant: 'entreprise' }),
      moduleItem('commandes', { id: 'ent-commande', space: 'entreprise', variant: 'entreprise' }),
      moduleItem('supports', { id: 'ent-supports', space: 'entreprise', variant: 'entreprise' }),
      moduleItem('paiement', { id: 'ent-paiement', space: 'entreprise', variant: 'entreprise' }),
      moduleItem('flotte', { id: 'ent-flotte', space: 'entreprise', variant: 'entreprise' }),
      // moduleItem('fidelite', { id: 'ent-fidelite', space: 'entreprise', variant: 'entreprise' }),
      moduleItem('incidents', { id: 'ent-incidents', space: 'entreprise', variant: 'entreprise' }),
      moduleItem('notifications', { id: 'ent-notifications', space: 'entreprise', variant: 'entreprise' }),
      moduleItem('justificatifs', { id: 'ent-historique', space: 'entreprise', variant: 'entreprise' }),
      // Historique des transactions : accessible par URL depuis les
      // justificatifs, jamais affiché dans la sidebar.
      moduleItem('historique', { id: 'ent-historique-list', space: 'entreprise', variant: 'entreprise', hidden: true }),
      moduleItem('utilisateurs', { id: 'ent-utilisateurs', space: 'entreprise', variant: 'entreprise' }),
      moduleItem('parametres', { id: 'ent-parametres', space: 'entreprise', variant: 'entreprise' }),
    ],
  },
  // Gestionnaire de flotte — tableau de bord, commandes, supports, flotte,
  // réclamations, notifications.
  {
    id: 'section-gestionnaire-flotte',
    label: 'clientNav.entreprise.sectionGestionnaireFlotte',
    path: gestionnaireFlotte.root,
    allowedTypes: ENTREPRISE,
    children: [
      moduleItem('dashboard', { id: 'gf-dashboard', space: 'entreprise', variant: 'gestionnaireFlotte' }),
      moduleItem('commandes', { id: 'gf-commande', space: 'entreprise', variant: 'gestionnaireFlotte' }),
      moduleItem('supports', { id: 'gf-supports', space: 'entreprise', variant: 'gestionnaireFlotte' }),
      moduleItem('paiement', { id: 'gf-paiement', space: 'entreprise', variant: 'gestionnaireFlotte' }),
      moduleItem('flotte', { id: 'gf-flotte', space: 'entreprise', variant: 'gestionnaireFlotte' }),
      moduleItem('incidents', { id: 'gf-incidents', space: 'entreprise', variant: 'gestionnaireFlotte' }),
      moduleItem('notifications', { id: 'gf-notifications', space: 'entreprise', variant: 'gestionnaireFlotte' }),
      // Accès conservé à la page compte, sans entrée de sidebar supplémentaire.
      moduleItem('parametres', { id: 'gf-parametres', space: 'entreprise', variant: 'entreprise', hidden: true }),
    ],
  },
  // Directeur financier — tableau de bord, transactions, commandes, fidélité,
  // réclamations, notifications.
  {
    id: 'section-directeur-financier',
    label: 'clientNav.entreprise.sectionDirecteurFinancier',
    path: directeurFinancier.root,
    allowedTypes: ENTREPRISE,
    children: [
      moduleItem('dashboard', { id: 'df-dashboard', space: 'entreprise', variant: 'directeurFinancier' }),
      moduleItem('transactions', { id: 'df-transactions', space: 'entreprise', variant: 'directeurFinancier' }),
      moduleItem('commandes', { id: 'df-commande', space: 'entreprise', variant: 'directeurFinancier' }),
      moduleItem('paiement', { id: 'df-paiement', space: 'entreprise', variant: 'directeurFinancier' }),
      moduleItem('fidelite', { id: 'df-fidelite', space: 'entreprise', variant: 'directeurFinancier' }),
      moduleItem('incidents', { id: 'df-incidents', space: 'entreprise', variant: 'directeurFinancier' }),
      moduleItem('notifications', { id: 'df-notifications', space: 'entreprise', variant: 'directeurFinancier' }),
      // Routes accessibles par URL mais absentes de la sidebar, comme avant.
      moduleItem('historique', { id: 'df-historique', space: 'entreprise', variant: 'directeurFinancier', hidden: true }),
      moduleItem('justificatifs', { id: 'df-justificatifs', space: 'entreprise', variant: 'directeurFinancier', hidden: true }),
      moduleItem('parametres', { id: 'df-parametres', space: 'entreprise', variant: 'entreprise', hidden: true }),
    ],
  },
  {
    id: 'section-particulier',
    label: 'clientNav.particulier.section',
    path: particulier.root,
    allowedTypes: PARTICULIER,
    children: [
      moduleItem('dashboard', { id: 'part-dashboard', space: 'particulier', variant: 'particulier' }),
      moduleItem('transactions', { id: 'part-transactions', space: 'particulier', variant: 'particulier' }),
      moduleItem('paiement', { id: 'part-paiement', space: 'particulier', variant: 'particulier' }),
      moduleItem('commandes', { id: 'part-commande', space: 'particulier', variant: 'particulier' }),
      moduleItem('supports', { id: 'part-supports', space: 'particulier', variant: 'particulier' }),
      moduleItem('flotte', { id: 'part-flotte', space: 'particulier', variant: 'particulier' }),
      moduleItem('historique', { id: 'part-historique', space: 'particulier', variant: 'particulier' }),
      moduleItem('fidelite', { id: 'part-fidelite', space: 'particulier', variant: 'particulier' }),
      moduleItem('incidents', { id: 'part-incidents', space: 'particulier', variant: 'particulier' }),
      moduleItem('notifications', { id: 'part-notifications', space: 'particulier', variant: 'particulier' }),
      moduleItem('parametres', { id: 'part-parametres', space: 'particulier', variant: 'particulier' }),
      // Routes accessibles depuis les pages mais hors sidebar.
      moduleItem('stations', { id: 'part-stations', space: 'particulier', variant: 'particulier', hidden: true }),
      moduleItem('flotteTickets', { id: 'part-flotte-tickets', space: 'particulier', variant: 'particulier', hidden: true }),
    ],
  },
  {
    id: 'section-account',
    label: 'clientNav.account.section',
    path: account.root,
    allowedTypes: BOTH,
    children: [
      moduleItem('profil', { id: 'account-profile', space: 'entreprise', variant: 'entreprise' }),
    ],
  },
]

/**
 * Filtre récursif des entrées autorisées pour un rôle déjà résolu.
 *
 * `isRoleResolving` reproduit l'attente de la sidebar : tant que le rôle
 * fonctionnel n'est pas connu, seul le menu compte est affiché (jamais le menu
 * admin par défaut).
 */
export function filterMenuForRole(
  items: MenuItem[],
  type: AccountType,
  role: ClientRole | null,
  isRoleResolving = false,
): MenuItem[] {
  const context = createClientAccessContext(type, role)
  const isEnterprise = type === 'entreprise'
  const isClientAdmin = !isEnterprise || role === null

  // Rôle fonctionnel sans section dédiée (ex. conducteur) : uniquement le
  // profil, jamais l'héritage du menu admin.
  if (isEnterprise && role === 'conductor') {
    return items
      .filter((item) => item.id === 'section-account')
      .map((item) => ({
        ...item,
        children: item.children?.filter((child) => child.moduleId === 'profil'),
      }))
  }

  if (isEnterprise && isClientAdmin && isRoleResolving) {
    return items
      .filter((item) => item.id === 'section-account')
      .map((item) => ({ ...item, children: item.children }))
  }

  const filter = (list: MenuItem[]): MenuItem[] => {
    const out: MenuItem[] = []

    for (const item of list) {
      if (!item.allowedTypes.includes(type)) continue

      if (item.moduleId && !canAccess(context, getClientModule(item.moduleId))) {
        continue
      }

      if (isEnterprise && !item.moduleId) {
        if (ROLE_SECTION_IDS.has(item.id)) {
          if (!role || ROLE_SECTIONS[role] !== item.id) continue
        } else if (item.id === 'section-entreprise' && !isClientAdmin) {
          continue
        }
      }

      const children = item.children ? filter(item.children) : undefined
      if (item.children && (!children || children.length === 0)) continue

      out.push(children ? { ...item, children } : { ...item })
    }

    return out
  }

  return filter(items)
}

/**
 * Filtre historique (signature conservée) : résout le rôle depuis les groupes
 * Django puis délègue à `filterMenuForRole`.
 */
export function filterMenu(
  items: MenuItem[],
  type: AccountType,
  user?: ClientRoleUser | null,
  groupIdsByRole: Partial<Record<ClientRole, number>> = {},
): MenuItem[] {
  const role = type === 'entreprise' ? resolveClientRole(user, groupIdsByRole) : null
  return filterMenuForRole(items, type, role)
}

/** Retire les entrées techniques (`hidden`) et leurs sections vidées. */
export function filterVisibleMenu(items: MenuItem[]): MenuItem[] {
  return items
    .filter((item) => !item.hidden)
    .map((item) =>
      item.children
        ? { ...item, children: filterVisibleMenu(item.children) }
        : item,
    )
    .filter((item) => !item.children || item.children.length > 0)
}

/** Aplatit l'arbre (sections incluses) — utilisé par la garde de routes. */
export function flattenMenu(items: MenuItem[]): MenuItem[] {
  return items.flatMap((item) =>
    item.children ? [item, ...flattenMenu(item.children)] : [item],
  )
}
