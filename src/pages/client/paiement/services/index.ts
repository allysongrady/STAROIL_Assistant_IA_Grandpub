import { apiClient } from '@/lib'
import { PAIEMENTS_BASE_PATH } from '../constants'
import type { Paginated, PaginatedPaiements, Paiement, PaiementFilters, ReferentielItem } from '../types'

type Raw = Record<string, unknown>

function asRecord(value: unknown): Raw {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Raw) : {}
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

function toId(value: unknown): number | string | null {
  if (value === null || value === undefined || value === '') return null
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim() !== '') {
    const trimmed = value.trim()
    const asNum = Number(trimmed)
    return Number.isFinite(asNum) && /^\d+$/.test(trimmed) ? asNum : trimmed
  }
  return null
}

function extractDisplay(raw: Raw, base: string): { id: number | string | null; display: string | null; code: string | null } {
  const nested = asRecord(raw[base])
  const id = toId(raw[base] ?? nested.id)
  const display = firstString(
    raw[`${base}_display`],
    raw[`${base}_libelle`],
    raw[`${base}_label`],
    raw[`${base}_nom`],
    nested.libelle,
    nested.label,
    nested.description,
    nested.nom,
    nested.symbole,
    nested.code,
  )
  const code = firstString(raw[`${base}_code`], nested.code)
  return { id, display, code }
}

function normalizePaiement(value: unknown): Paiement {
  const raw = asRecord(value)
  const mode = extractDisplay(raw, 'mode_paiement')
  const devise = extractDisplay(raw, 'devise')
  const statut = extractDisplay(raw, 'statut_paiement')

  return {
    id: firstString(raw.id) ?? '',
    reference: firstString(raw.reference),
    transaction: firstString(raw.transaction),
    commande: firstString(raw.commande),
    mode_paiement: mode.id,
    mode_paiement_display: mode.display,
    mode_paiement_code: mode.code,
    devise: devise.id,
    devise_display: devise.display,
    devise_code: devise.code ?? (typeof devise.display === 'string' && devise.display.length <= 5 ? devise.display : null),
    montant: toNumberOrNull(raw.montant),
    carte_quatre_derniers_chiffres: firstString(raw.carte_quatre_derniers_chiffres),
    telephone_payeur: firstString(raw.telephone_payeur),
    montant_recu: toNumberOrNull(raw.montant_recu),
    monnaie_rendue: toNumberOrNull(raw.monnaie_rendue),
    date_echeance: firstString(raw.date_echeance),
    preuve_paiement: firstString(raw.preuve_paiement),
    statut_paiement: statut.id,
    statut_paiement_display: statut.display,
    statut_paiement_code: statut.code,
    fournisseur_paiement: firstString(raw.fournisseur_paiement),
    reference_externe: firstString(raw.reference_externe),
    idempotency_key: firstString(raw.idempotency_key),
    motif_echec: firstString(raw.motif_echec),
    date_initiation: firstString(raw.date_initiation),
    date_confirmation: firstString(raw.date_confirmation),
    created_at: firstString(raw.created_at),
    updated_at: firstString(raw.updated_at),
  }
}

function normalizePaginated<T>(data: unknown, normalizeItem: (item: unknown) => T): Paginated<T> {
  if (Array.isArray(data)) {
    const results = data.map(normalizeItem)
    return { count: results.length, next: null, previous: null, results }
  }
  const raw = asRecord(data)
  const source = Array.isArray(raw.results) ? raw.results : Array.isArray(raw.data) ? raw.data : []
  const results = source.map(normalizeItem)
  return {
    count: toNumberOrNull(raw.count) ?? results.length,
    next: typeof raw.next === 'string' ? raw.next : null,
    previous: typeof raw.previous === 'string' ? raw.previous : null,
    results,
  }
}

export async function listPaiements(filters: PaiementFilters = {}): Promise<PaginatedPaiements> {
  const { data } = await apiClient.get<unknown>(`${PAIEMENTS_BASE_PATH}/`, { params: { ...filters } })
  return normalizePaginated(data, normalizePaiement)
}

export async function getPaiement(id: string): Promise<Paiement> {
  const { data } = await apiClient.get<unknown>(`${PAIEMENTS_BASE_PATH}/${id}/`)
  return normalizePaiement(data)
}

function normalizeRef(value: unknown): ReferentielItem {
  const raw = asRecord(value)
  return {
    id: toNumberOrNull(raw.id) ?? 0,
    code: firstString(raw.code),
    libelle: firstString(raw.libelle, raw.nom),
    description: firstString(raw.description),
    symbole: firstString(raw.symbole),
  }
}

async function listRef(path: string): Promise<ReferentielItem[]> {
  const { data } = await apiClient.get<unknown>(path, { params: { page_size: 200 } })
  return normalizePaginated(data, normalizeRef).results
}

export function listModesPaiement() {
  return listRef('/core/modes-paiement/')
}

export function listStatutsPaiement() {
  return listRef('/core/statuts-paiement/')
}

export function listDevises() {
  return listRef('/core/devises/')
}
