// Accès aux modules de l'espace client : helper unique partagé par le menu et
// par la garde de routes.
//
// Le rôle fonctionnel vient des groupes Django (`resolveClientRole`), jamais
// d'un choix local. Le backend reste l'autorité réelle : ce filtre ne sert
// qu'à masquer ce que l'utilisateur ne peut pas utiliser et à éviter les
// écrans vides.
import {
  CLIENT_MODULES,
  getClientModule,
  resolveClientVariant,
  type ClientModule,
  type ClientModuleId,
  type ClientVariant,
} from '@/config/clientModules'
import type { ClientRole } from '@/lib/clientRoles'
import type { ClientSpace } from '@/navigation/types'
import type { AccountType } from '@/types'

export interface ClientAccessContext {
  /** Type de client de la session (`AuthUser.type`). */
  type: AccountType
  /** Rôle fonctionnel résolu ; `null` = compte administrateur. */
  role: ClientRole | null
}

/** Construit le contexte d'accès à partir de l'espace et du rôle courants. */
export function createClientAccessContext(
  space: ClientSpace,
  role: ClientRole | null,
): ClientAccessContext {
  return { type: space, role }
}

/**
 * Le module est-il ouvert à ce contexte ?
 *
 * - le type de client doit figurer dans `allowedTypes` ;
 * - un client particulier n'a pas de rôles fonctionnels : tout module autorisé
 *   pour son type lui est ouvert ;
 * - côté entreprise, l'administrateur (aucun groupe fonctionnel) suit
 *   `access.admin`, un sous-utilisateur suit `access.roles`.
 */
export function canAccess(
  context: ClientAccessContext,
  module: ClientModule,
): boolean {
  if (!module.allowedTypes.includes(context.type)) return false
  if (context.type === 'particulier') return true

  if (context.role === null) return module.access.admin
  return module.access.roles.includes(context.role)
}

/** Variante courte : `canAccessModule(context, 'notifications')`. */
export function canAccessModule(
  context: ClientAccessContext,
  id: ClientModuleId,
): boolean {
  return canAccess(context, getClientModule(id))
}

/** Modules ouverts au contexte, dans l'ordre du registre. */
export function accessibleModules(
  context: ClientAccessContext,
): ClientModule[] {
  return CLIENT_MODULES.filter((module) => canAccess(context, module))
}

/** Variante d'URL correspondant au contexte (entreprise, gestionnaire, …). */
export function getContextVariant(context: ClientAccessContext): ClientVariant {
  return resolveClientVariant(context.type, context.role)
}
