import { apiClient } from '@/lib'
import {
  COMMANDES_BASE_PATH,
  COMMANDE_ACTION_CODES,
  COMMANDE_STATUT_ORDER,
  COMMANDE_TYPE_ORDER,
  MODES_REGLEMENT_PATH,
  VEHICULES_REFERENTIEL_PATH,
} from '../constants'
import type {
  Commande,
  CommandeActionCode,
  CommandeCreateValues,
  CommandeFilters,
  CommandeHistoriqueEntry,
  CommandeStatut,
  CommandeType,
  DeviseRef,
  ModePaiementRef,
  ModeReglementItem,
  Paginated,
  PaginatedCommandes,
  StatutCommandeRef,
  TypeCommandeRef,
  VehiculeReferentielItem,
  VehiculeResume,
} from '../types'

// -----------------------------------------------------------------------------
// Normalisation défensive : le Back est la source de vérité, mais on tolère des
// noms de champs alternatifs pour rester robuste aux évolutions du contrat.
// -----------------------------------------------------------------------------
type Raw = Record<string, unknown>

function asRecord(value: unknown): Raw {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Raw)
    : {}
}

function firstString(...values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value === 'string' && value.trim() !== '') return value
    if (typeof value === 'number') return String(value)
  }
  return null
}

function toNumberOrNull(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function normalizeCode<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  const text = String(value ?? '').trim().toUpperCase()
  return (allowed as readonly string[]).includes(text) ? (text as T) : fallback
}

function normalizeStatut(value: unknown): CommandeStatut {
  return normalizeCode<CommandeStatut>(value, COMMANDE_STATUT_ORDER, 'BROUILLON')
}

function normalizeType(value: unknown): CommandeType {
  return normalizeCode<CommandeType>(value, COMMANDE_TYPE_ORDER, 'CARTES')
}

function normalizeActions(value: unknown): CommandeActionCode[] {
  if (!Array.isArray(value)) return []
  return value
    .map((item) => String(item ?? '').trim().toUpperCase())
    .filter((code): code is CommandeActionCode =>
      (COMMANDE_ACTION_CODES as readonly string[]).includes(code),
    )
}

function normalizeVehicule(value: unknown): VehiculeResume | null {
  if (value === null || value === undefined) return null
  if (typeof value === 'string' || typeof value === 'number') {
    const id = String(value)
    return { id, immatriculation: id, marque: null, modele: null }
  }
  const raw = asRecord(value)
  const id = firstString(raw.id)
  if (!id) return null
  return {
    id,
    immatriculation: firstString(raw.immatriculation, raw.numero, raw.plaque) ?? '',
    marque: firstString(raw.marque),
    modele: firstString(raw.modele),
  }
}

function normalizeCommande(value: unknown): Commande {
  const raw = asRecord(value)
  const rawTypeCarburant = raw.type_carburant
  const typeCarburantRecord = asRecord(rawTypeCarburant)
  const ticketList = Array.isArray(raw.tickets) ? raw.tickets : []
  const nested = asRecord(raw.ticket_details ?? raw.ticket ?? ticketList[0] ?? raw.transaction_ticket ?? raw.transaction ?? raw.details_ticket)
  const ticket = Object.keys(nested).length > 0 ? nested : raw
  const stationRaw = asRecord(ticket.station)
  const ticketNumberRaw = firstString(ticket.numero_ticket, ticket.ticket_numero, ticket.reference_ticket, ticket.reference, ticket.numero)
  const ticketNumber = ticketNumberRaw && !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(ticketNumberRaw)
    ? ticketNumberRaw
    : null
  const hasTicketDetails = Boolean(
    ticketNumber || ticket.station_display || ticket.station || ticket.type_carburant_display ||
    ticket.support_numero || ticket.pompe_display || ticket.date_transaction || ticket.volume_servi ||
    ticket.solde_avant || ticket.points_gagnes,
  )
  const ticketDetails = hasTicketDetails
    ? {
        numero: ticketNumber,
        date: firstString(ticket.date_transaction, ticket.date, ticket.created_at),
        station: firstString(ticket.station_display, ticket.station_nom, stationRaw.nom, stationRaw.name),
        adresse_station: firstString(ticket.station_adresse, ticket.adresse_station, stationRaw.adresse, stationRaw.address),
        pompe: firstString(ticket.pompe_display, ticket.pompe),
        pompiste: firstString(ticket.pompiste_display, ticket.pompiste, ticket.user_username),
        client: firstString(ticket.client_display, ticket.client_nom, raw.client_display),
        carte: firstString(ticket.support_numero, ticket.carte_numero, ticket.numero_carte, ticket.carte),
        immatriculation: firstString(ticket.immatriculation_relevee, ticket.vehicule_immatriculation, ticket.vehicule_display),
        carburant: firstString(ticket.type_carburant_display, ticket.carburant_display, ticket.carburant),
        quantite: toNumberOrNull(ticket.volume_servi ?? ticket.quantite),
        prix_unitaire: toNumberOrNull(ticket.prix_unitaire),
        total: toNumberOrNull(ticket.montant_total ?? ticket.montant),
        // `devise` peut être l'ID du référentiel ; seul le libellé/code est affichable.
        devise: firstString(ticket.devise_display, typeof ticket.devise === 'string' ? ticket.devise : null),
        mode_paiement: firstString(ticket.mode_paiement_display, ticket.mode_reglement_display),
        solde_avant: toNumberOrNull(ticket.solde_avant),
        solde_apres: toNumberOrNull(ticket.solde_apres),
        points_gagnes: toNumberOrNull(ticket.points_gagnes ?? ticket.points),
      }
    : null
  // The API display field is authoritative: statut_commande is an integer ID
  // and must never be interpreted as a legacy enum value.
  const rawStatut = raw.statut_commande_display ?? raw.statut_display ?? raw.statut_code ?? raw.statut_commande_code ?? raw.statut ?? raw.statut_commande
  const statut = normalizeStatut(rawStatut)
  const rawStatutText = typeof rawStatut === 'string' ? rawStatut.trim() : ''
  const statutCode = firstString(raw.statut_code, raw.statut_commande_code) ??
    (rawStatutText && toNumberOrNull(rawStatutText) === null ? rawStatutText : null)
  const type = normalizeType(raw.type ?? raw.type_commande)
  const createdAt =
    firstString(raw.created_at, raw.date_creation, raw.date_commande) ?? new Date().toISOString()
  const id = firstString(raw.id) ?? ''

  return {
    id,
    reference:
      firstString(raw.reference, raw.reference_commande, raw.numero, raw.code) ?? id,
    statut,
    statut_display:
      firstString(raw.statut_commande_display, raw.statut_display) ?? statut,
    statut_code: statutCode,
    type,
    type_display: firstString(raw.type_display, raw.type_commande_display) ?? type,
    montant: toNumberOrNull(raw.montant ?? raw.montant_total),
    quantite: toNumberOrNull(raw.quantite),
    mode_reglement: (raw.mode_reglement ?? null) as number | string | null,
    mode_reglement_display:
      firstString(raw.mode_reglement_display, raw.mode_paiement_display) ?? '',
    vehicule: normalizeVehicule(raw.vehicule),
    commentaire: firstString(raw.commentaire),
    motif_rejet: firstString(raw.motif_rejet, raw.motif, raw.raison_rejet),
    date_commande: firstString(raw.date_commande),
    created_at: createdAt,
    updated_at: firstString(raw.updated_at, raw.created_at) ?? createdAt,
    actions_possibles: normalizeActions(raw.actions_possibles),
    client: firstString(raw.client),
    reference_paiement: firstString(raw.reference_paiement),
    type_commande: toNumberOrNull(raw.type_commande),
    mode_paiement: toNumberOrNull(raw.mode_paiement),
    type_carburant: toNumberOrNull(
      raw.type_carburant_id ?? typeCarburantRecord.id ?? rawTypeCarburant,
    ),
    type_carburant_display: firstString(
      raw.type_carburant_display,
      raw.type_carburant_code,
      typeCarburantRecord.code,
      typeCarburantRecord.description,
    ),
    volume_estime: toNumberOrNull(raw.volume_estime ?? raw.volume),
    devise: toNumberOrNull(raw.devise ?? raw.devise_id),
    devise_display: firstString(raw.devise_display, raw.devise_symbole, typeof raw.devise === 'string' ? raw.devise : null),
    statut_commande: toNumberOrNull(raw.statut_commande ?? raw.statut),
    validee_par: firstString(raw.validee_par),
    validee_par_username: firstString(raw.validee_par_username, raw.validateur_username, raw.validee_par_nom),
    ticket_details: ticketDetails,
  }
}

function normalizeHistoriqueEntry(value: unknown): CommandeHistoriqueEntry {
  const raw = asRecord(value)
  const statutRaw = raw.statut ?? raw.statut_commande
  const date =
    firstString(raw.date, raw.created_at, raw.date_transition, raw.date_maj) ?? ''
  const hasStatut = statutRaw !== undefined && statutRaw !== null && statutRaw !== ''

  return {
    id: firstString(raw.id) ?? `${date}-${String(statutRaw ?? '')}`,
    statut: hasStatut ? normalizeStatut(statutRaw) : null,
    statut_display: firstString(raw.statut_commande_display, raw.statut_display) ?? '',
    action: firstString(raw.action, raw.action_code),
    action_display: firstString(raw.action_display, raw.libelle, raw.action) ?? '',
    commentaire: firstString(raw.commentaire, raw.motif),
    utilisateur: firstString(raw.utilisateur, raw.user_username, raw.user),
    date,
  }
}

function normalizePaginated<T>(data: unknown, normalizeItem: (item: unknown) => T): Paginated<T> {
  if (Array.isArray(data)) {
    const results = data.map(normalizeItem)
    return { count: results.length, next: null, previous: null, results }
  }
  const raw = asRecord(data)
  const source = Array.isArray(raw.results)
    ? raw.results
    : Array.isArray(raw.data)
      ? raw.data
      : []
  const results = source.map(normalizeItem)
  return {
    count: toNumberOrNull(raw.count) ?? results.length,
    next: typeof raw.next === 'string' ? raw.next : null,
    previous: typeof raw.previous === 'string' ? raw.previous : null,
    results,
  }
}

function normalizeVehiculeItem(value: unknown): VehiculeReferentielItem {
  const raw = asRecord(value)
  return {
    id: firstString(raw.id) ?? '',
    immatriculation: firstString(raw.immatriculation, raw.numero, raw.plaque) ?? '',
    marque: firstString(raw.marque),
    modele: firstString(raw.modele),
  }
}

function normalizeModeReglement(value: unknown): ModeReglementItem {
  const raw = asRecord(value)
  const id = raw.id ?? firstString(raw.code) ?? ''
  return {
    id: typeof id === 'number' || typeof id === 'string' ? id : String(id),
    libelle: firstString(raw.libelle, raw.description, raw.nom, raw.code) ?? '',
  }
}

// -----------------------------------------------------------------------------
// Commandes
// -----------------------------------------------------------------------------
export async function listMesCommandes(
  filters: CommandeFilters = {},
): Promise<PaginatedCommandes> {
  const { data } = await apiClient.get<unknown>(`${COMMANDES_BASE_PATH}/`, {
    params: { ...filters },
  })
  return normalizePaginated(data, normalizeCommande)
}

export async function getMaCommande(id: string): Promise<Commande> {
  const { data } = await apiClient.get<unknown>(`${COMMANDES_BASE_PATH}/${id}/`)
  return normalizeCommande(data)
}

export async function getCommandeHistorique(id: string): Promise<CommandeHistoriqueEntry[]> {
  const { data } = await apiClient.get<unknown>(`${COMMANDES_BASE_PATH}/${id}/historique/`)
  if (Array.isArray(data)) return data.map(normalizeHistoriqueEntry)
  const raw = asRecord(data)
  const source = Array.isArray(raw.results)
    ? raw.results
    : Array.isArray(raw.historique)
      ? raw.historique
      : Array.isArray(raw.data)
        ? raw.data
        : []
  return source.map(normalizeHistoriqueEntry)
}

function toCommandePayload(values: CommandeCreateValues): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    client: values.client,
    type_commande: values.type_commande,
    montant_total: values.montant_total,
    ...(values.quantite != null ? { quantite: values.quantite } : {}),
    ...(values.validite_jours != null ? { validite_jours: values.validite_jours } : {}),
    ...(values.type_carburant !== undefined
      ? { type_carburant: values.type_carburant }
      : {}),
    ...(values.volume_estime !== undefined ? { volume_estime: values.volume_estime } : {}),
    mode_paiement: null,
    // Le Back exige ET `devise_id` ET `devise` (deux validations distinctes,
    // même identifiant). Retirer l'une des deux clés bloque la création.
    devise_id: values.devise_id,
    devise: values.devise_id,
    reference_paiement: values.reference_paiement,
    date_commande: values.date_commande,
  }
  // `statut_commande` n'est pas obligatoire côté Back : on ne l'envoie que
  // lorsqu'il est résolu (override manuel ou code détecté). Sinon le serveur
  // applique lui-même le statut initial — évite un « null » refusé.
  if (values.statut_commande !== null) {
    payload.statut_commande = values.statut_commande
  }
  return payload
}

export async function creerMaCommande(values: CommandeCreateValues): Promise<Commande> {
  const { data } = await apiClient.post<unknown>(
    `${COMMANDES_BASE_PATH}/`,
    toCommandePayload(values),
  )
  return normalizeCommande(data)
}

export async function modifierMaCommande(
  id: string,
  values: CommandeCreateValues,
): Promise<Commande> {
  const { data } = await apiClient.patch<unknown>(
    `${COMMANDES_BASE_PATH}/${id}/`,
    toCommandePayload(values),
  )
  return normalizeCommande(data)
}

export async function supprimerMaCommande(id: string): Promise<void> {
  await apiClient.delete(`${COMMANDES_BASE_PATH}/${id}/`)
}

/**
 * Exécute une action autorisée par le Back (SOUMETTRE / ANNULER / RECOMMENCER /
 * SUPPRIMER). MODIFIER n'est pas traité ici : il ouvre le formulaire d'édition.
 */
export async function executerActionCommande(
  id: string,
  action: CommandeActionCode,
): Promise<void> {
  if (action === 'SUPPRIMER') {
    await supprimerMaCommande(id)
    return
  }
  await apiClient.post(`${COMMANDES_BASE_PATH}/${id}/${action.toLowerCase()}/`)
}

// -----------------------------------------------------------------------------
// Référentiels du formulaire
// -----------------------------------------------------------------------------
export async function listVehiculesReferentiel(): Promise<VehiculeReferentielItem[]> {
  const { data } = await apiClient.get<unknown>(`${VEHICULES_REFERENTIEL_PATH}/`, {
    params: { page_size: 200 },
  })
  return normalizePaginated(data, normalizeVehiculeItem).results
}

export async function listModesReglement(): Promise<ModeReglementItem[]> {
  const { data } = await apiClient.get<unknown>(`${MODES_REGLEMENT_PATH}/`, {
    params: { page_size: 200 },
  })
  return normalizePaginated(data, normalizeModeReglement).results
}

// -----------------------------------------------------------------------------
// Référentiels à valeurs entières (formulaire unifié POST /clients/commandes/)
// -----------------------------------------------------------------------------
function normalizeTypeCommandeRef(value: unknown): TypeCommandeRef {
  const raw = asRecord(value)
  return {
    id: toNumberOrNull(raw.id) ?? 0,
    code: firstString(raw.code) ?? '',
    description: firstString(raw.description),
  }
}

function normalizeModePaiementRef(value: unknown): ModePaiementRef {
  const raw = asRecord(value)
  return {
    id: toNumberOrNull(raw.id) ?? 0,
    code: firstString(raw.code) ?? '',
    description: firstString(raw.description),
  }
}

function normalizeStatutCommandeRef(value: unknown): StatutCommandeRef {
  const raw = asRecord(value)
  return {
    id: toNumberOrNull(raw.id) ?? 0,
    code: firstString(raw.code) ?? '',
    description: firstString(raw.description),
  }
}

function normalizeDeviseRef(value: unknown): DeviseRef {
  const raw = asRecord(value)
  return {
    id: toNumberOrNull(raw.id) ?? 0,
    symbole: firstString(raw.symbole, raw.symbol, raw.code, raw.description) ?? '',
    code: firstString(raw.code),
    description: firstString(raw.description),
  }
}

/** Types de commande (GET /api/v1/core/types-commande/). */
export async function listTypesCommande(): Promise<TypeCommandeRef[]> {
  const { data } = await apiClient.get<unknown>('/core/types-commande/', {
    params: { page_size: 200 },
  })
  return normalizePaginated(data, normalizeTypeCommandeRef).results
}

/** Modes de paiement (GET /api/v1/core/modes-paiement/). */
export async function listModesPaiement(): Promise<ModePaiementRef[]> {
  const { data } = await apiClient.get<unknown>('/core/modes-paiement/', {
    params: { page_size: 200 },
  })
  return normalizePaginated(data, normalizeModePaiementRef).results
}

/** Statuts de commande (GET /api/v1/core/statuts-commande/). */
export async function listStatutsCommande(): Promise<StatutCommandeRef[]> {
  const { data } = await apiClient.get<unknown>('/core/statuts-commande/', {
    params: { page_size: 200 },
  })
  return normalizePaginated(data, normalizeStatutCommandeRef).results
}

/** Devises (GET /api/v1/core/devises/). */
export async function listDevises(): Promise<DeviseRef[]> {
  const { data } = await apiClient.get<unknown>('/core/devises/', {
    params: { page_size: 200 },
  })
  return normalizePaginated(data, normalizeDeviseRef).results
}
