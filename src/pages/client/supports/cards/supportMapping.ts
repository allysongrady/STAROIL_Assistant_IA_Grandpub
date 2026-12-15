// Adaptateur entre le payload back-office GET /clients/supports/ et la vue
// « cartes & tickets » de l'espace client.
//
// Le endpoint renvoie les mêmes champs que le back-office (`type_support`,
// `statut_support`, `*_display`, `vehicule_display`) ; cette couche ajoute les
// codes résolus via /core/types-support/ et /core/statuts-support/ pour que
// l'UI ne dépende plus des identifiants numériques codés en dur.
import type { Support } from '@/types'
import type {
  BackofficeSupport,
  StatutSupportRef,
  TypeSupportRef,
} from '@/services/supports'

/** Support enrichi des codes métier résolus depuis les référentiels. */
export interface UiSupport extends Support {
  commande?: string | null
  client_display?: string
  type_code?: string
  statut_code?: string
  type_support_display?: string
  statut_support_display?: string
  vehicule_display?: string | null
  /** Référence de la carte parente (les tickets la partagent). */
  numero_carte?: string | null
}

export function toUiSupport(
  support: BackofficeSupport,
  types: TypeSupportRef[],
  statuts: StatutSupportRef[],
): UiSupport {
  return {
    id: support.id,
    commande: support.commande ?? null,
    client_id: support.client,
    client_display: support.client_display,
    type_support_id: support.type_support,
    numero_unique: support.numero_unique,
    qr_code_data: support.qr_code_data,
    solde_montant: Number(support.solde_montant ?? 0),
    solde_volume:
      support.solde_volume != null ? Number(support.solde_volume) : null,
    vehicule_id: support.vehicule,
    statut_support_id: support.statut_support,
    date_emission: support.date_emission ?? '',
    date_expiration: support.date_expiration,
    date_blocage: support.date_blocage,
    motif_blocage: support.motif_blocage,
    est_personnalise: support.est_personnalise,
    last_used_at: support.last_used_at,
    nb_tentatives_pin: support.nb_tentatives_pin,
    created_at: support.created_at,
    updated_at: support.updated_at,
    type_code: types.find((item) => item.id === support.type_support)?.code,
    statut_code: statuts.find((item) => item.id === support.statut_support)?.code,
    type_support_display: support.type_support_display,
    statut_support_display: support.statut_support_display,
    vehicule_display: support.vehicule_display,
    numero_carte: support.numero_carte ?? null,
  }
}

const norm = (value?: string | null) => (value ?? '').trim().toUpperCase()

/** Ticket électronique (vs carte carburant). */
export function isTicketSupport(support: UiSupport): boolean {
  return norm(support.type_code).includes('TICKET')
}

/** Carte carburant. */
export function isCardSupport(support: UiSupport): boolean {
  return norm(support.type_code).includes('CART')
}

/** Statut « utilisable » : ACTIF côté cartes, VALIDÉ/ACTIF côté tickets. */
export function isActiveSupport(support: UiSupport): boolean {
  const code = norm(support.statut_code)
  if (!code) return support.statut_support_id === 1
  return /ACTIF|ACTIVE|VALID/.test(code)
}

/**
 * Clé de statut pour `StatusBadge` — même logique que l'ancienne version
 * (cartes : actif/bloqué ; tickets : valid/used/cancelled/expired) mais
 * résolue depuis le code du référentiel au lieu d'identifiants en dur.
 */
export function supportStatusKind(support: UiSupport): string {
  const code = norm(support.statut_code)
  if (isTicketSupport(support)) {
    if (/ANNU|CANCEL/.test(code)) return 'cancelled'
    if (/EXPIRE|EXPIR/.test(code)) return 'expired'
    if (/UTILIS|USE|CONSOMM/.test(code)) return 'used'
    return 'valid'
  }
  return isActiveSupport(support) ? 'active' : 'blocked'
}
