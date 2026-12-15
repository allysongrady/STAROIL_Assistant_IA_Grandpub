// Carte d'une commande — même logique que le back-office (ventes/commandes).
//
// Règle métier : une commande de type « Carte » réglée EST la carte. Le visuel
// est construit directement depuis la commande relue via GET /ventes/commandes/{id}/,
// avec le code carburant résolu via GET /core/types-carburant/.
import type { Commande } from '../types'
import { normalizeCommandeStatutCode, resolveCommandeTypeKey } from '../constants'
import type { CarteData } from './CarteDialogeu'

/** Vrai si la commande est une commande de carte (type résolu depuis le référentiel). */
export function isCommandeCarte(
  commande: Commande,
  typeRef?: { code?: string | null; description?: string | null } | null,
): boolean {
  const resolved = typeRef ?? { code: commande.type_commande_display }
  return resolveCommandeTypeKey(resolved) === 'carte'
}

/**
 * La carte n'est visible qu'une fois le paiement validé : statut « REGLEE » ou
 * « LIVREE » (accepté pour les commandes déjà livrées).
 */
export function canShowCommandeCarte(
  commande: Commande,
  typeRef?: { code?: string | null; description?: string | null } | null,
): boolean {
  if (!isCommandeCarte(commande, typeRef)) return false
  const code = normalizeCommandeStatutCode(commande.statut_commande_display)
  return code === 'REGLEE' || code === 'LIVREE'
}

/** Numéro de carte : champ dédié si disponible, sinon référence de paiement. */
export function commandeCarteNumero(commande: Commande): string | null {
  return commande.numero_carte?.trim() || commande.reference_paiement?.trim() || null
}

/**
 * Date d'émission de la carte : livraison, sinon règlement, sinon dernière mise
 * à jour de la commande.
 */
export function commandeCarteEmission(commande: Commande): string | null {
  return commande.date_livraison ?? commande.date_reglement ?? commande.updated_at ?? null
}

// Durée de validité d'une carte (verso : « valable 3 ans »).
export const CARTE_VALIDITE_ANS = 3

const pad = (n: number) => String(n).padStart(2, '0')

function parseDate(value: string | null | undefined): Date | null {
  if (!value) return null
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

// 22-10-2026
function formatDateFr(date: Date | null): string | undefined {
  return date
    ? `${pad(date.getDate())}-${pad(date.getMonth() + 1)}-${date.getFullYear()}`
    : undefined
}

// 10/29
function formatExpiryShort(date: Date | null): string | undefined {
  return date ? `${pad(date.getMonth() + 1)}/${String(date.getFullYear()).slice(-2)}` : undefined
}

// 7712000488312026 → 7712 0004 8831 2026 ; sinon valeur telle quelle.
function formatNumero(raw: string): string {
  const compact = raw.replace(/\s+/g, '')
  return /^\d+$/.test(compact) ? compact.replace(/(\d{4})(?=\d)/g, '$1 ') : raw
}

export interface TypeCarburantRef {
  id: number
  code: string
  description: string | null
}

type CarburantField =
  | number
  | string
  | { id?: number | string; code?: string | null; description?: string | null }
  | null
  | undefined

/** Champs carte exposés par GET /ventes/commandes/{id}/ en plus de `Commande`. */
export type CommandeCarteSource = Omit<Commande, 'type_carburant'> & {
  type_carburant?: CarburantField
  type_carburant_display?: string | null
  immatriculation?: string | null
}

/**
 * Source UNIQUE du libellé carburant de la carte : le CODE du référentiel est
 * prioritaire (ex. `GAZOIL`), la description n'a pas sa place sur une carte.
 */
export function resolveCommandeCarburant(
  commande: Commande,
  typesCarburant: TypeCarburantRef[],
): string | undefined {
  const source = commande as CommandeCarteSource
  const field = source.type_carburant

  let id: string | null = null
  if (field != null && field !== '') {
    if (typeof field === 'object') {
      const inline = field.code || field.description
      if (inline) return inline
      id = field.id != null ? String(field.id) : null
    } else {
      id = String(field)
    }
  }
  if (id !== null) {
    const found = typesCarburant.find((t) => String(t.id) === id)
    if (found) return found.code || found.description || undefined
  }
  return source.type_carburant_display || undefined
}

export interface CommandeCarteInput {
  commande: Commande
  /** Support émis pour cette commande : son UUID est le QR lu en station. */
  support?: {
    numero_unique: string
    numero_carte?: string | null
    qr_code_data?: string | null
  } | null
  qrCodeImage?: string | null
  /** Types de carburant du référentiel, pour résoudre le CODE affiché. */
  typesCarburant?: TypeCarburantRef[]
  /** Raison sociale du client, sinon `client_display` de la commande. */
  titulaire?: string | null
  telephone?: string | null
  adresse?: string | null
  email?: string | null
}

/**
 * CONSTRUCTEUR UNIQUE des données du visuel recto/verso — identique au
 * back-office : même numéro, mêmes dates (+3 ans), QR provenant du support.
 */
export function carteFromCommande({
  commande,
  support,
  qrCodeImage,
  typesCarburant = [],
  titulaire,
  telephone,
  adresse,
  email,
}: CommandeCarteInput): Partial<CarteData> {
  const source = commande as CommandeCarteSource
  const numeroBrut =
    support?.numero_carte?.trim() ||
    support?.numero_unique?.trim() ||
    commande.numero_carte?.trim() ||
    commande.reference_paiement?.trim() ||
    commande.id.slice(0, 8)

  const emission = parseDate(
    commande.date_livraison ??
      commande.date_reglement ??
      commande.updated_at ??
      commande.date_commande,
  )
  const expiration = emission ? new Date(emission) : null
  if (expiration) expiration.setFullYear(expiration.getFullYear() + CARTE_VALIDITE_ANS)

  return {
    titulaire: titulaire?.trim() || commande.client_display || undefined,
    numero: formatNumero(numeroBrut),
    qrCodeData: support?.qr_code_data ?? null,
    qrCodeImage: qrCodeImage ?? undefined,
    expiration: formatExpiryShort(expiration),
    dateEmission: formatDateFr(emission),
    dateExpiration: formatDateFr(expiration),
    carburant: resolveCommandeCarburant(commande, typesCarburant),
    immatriculation: source.immatriculation || undefined,
    reseau: 'Tout le réseau',
    telephone: telephone?.trim() || undefined,
    adresse: adresse?.trim() || undefined,
    email: email?.trim() || undefined,
  }
}
