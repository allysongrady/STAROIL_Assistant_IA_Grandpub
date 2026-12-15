// Services du module Fidélité particulier.
//
// `apiClient` préfixe déjà avec /api/v1 (voir config/env), d'où les chemins
// relatifs ci-dessous. La réponse du résumé varie selon le backend (objet
// résumé, liste ou enveloppe paginée) : `normalizeFidelite` la ramène au
// contrat `MyFidelite`.
import { apiClient } from '@/lib'
import type {
  EchangeRecompensePayload,
  FideliteMouvement,
  FideliteProgramme,
  FideliteRecompense,
  MyFidelite,
} from '../types'

type RawRecord = Record<string, unknown>

function toNumber(value: unknown, fallback = 0): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function toStringId(value: unknown, fallback: string): string {
  if (typeof value === 'string' && value) return value
  if (typeof value === 'number') return String(value)
  return fallback
}

function pick<T>(record: RawRecord, keys: string[]): T | undefined {
  for (const key of keys) {
    if (record[key] !== undefined && record[key] !== null) return record[key] as T
  }
  return undefined
}

function normalizeProgramme(value: unknown): FideliteProgramme | null {
  if (typeof value !== 'object' || value === null) return null
  const record = value as RawRecord
  const nom = pick<string>(record, ['nom', 'name', 'titre', 'title'])
  if (!nom) return null
  return {
    id: toStringId(record.id, nom),
    nom,
    description: pick<string>(record, ['description', 'regle_attribution']) ?? null,
  }
}

function normalizeMouvement(value: unknown, index: number): FideliteMouvement {
  const record = (typeof value === 'object' && value !== null ? value : {}) as RawRecord
  return {
    id: toStringId(record.id, `mvt-${index}`),
    nb_points: toNumber(pick<unknown>(record, ['nb_points', 'points', 'montant_points'])),
    description:
      pick<string>(record, ['description', 'label', 'motif', 'libelle']) ?? null,
    created_at:
      pick<string>(record, ['created_at', 'date', 'date_creation']) ??
      new Date().toISOString(),
  }
}

function normalizeRecompense(value: unknown, index: number): FideliteRecompense {
  const record = (typeof value === 'object' && value !== null ? value : {}) as RawRecord
  const nom = pick<string>(record, ['nom', 'name', 'titre', 'title']) ?? `Cadeau ${index + 1}`
  return {
    id: toStringId(record.id, nom),
    nom,
    cout_points: toNumber(
      pick<unknown>(record, ['cout_points', 'cost', 'points_requis', 'prix_points']),
    ),
    description: pick<string>(record, ['description']) ?? null,
    visuel: pick<string>(record, ['visuel', 'icon', 'icone', 'image']) ?? null,
  }
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : []
}

function normalizeFidelite(data: unknown): MyFidelite {
  // Enveloppe paginée DRF ou liste brute : les lignes portent les mouvements.
  const items = Array.isArray(data)
    ? data
    : (typeof data === 'object' &&
        data !== null &&
        Array.isArray((data as RawRecord).results)
        ? ((data as RawRecord).results as unknown[])
        : null)

  if (items) {
    const mouvements = items.map(normalizeMouvement)
    const cumules = mouvements
      .filter((m) => m.nb_points > 0)
      .reduce((total, m) => total + m.nb_points, 0)
    const utilises = Math.abs(
      mouvements.filter((m) => m.nb_points < 0).reduce((total, m) => total + m.nb_points, 0),
    )
    return {
      solde_points: cumules - utilises,
      points_cumules_total: cumules,
      points_utilises_total: utilises,
      programme: null,
      mouvements,
      recompenses: [],
    }
  }

  const record = (typeof data === 'object' && data !== null ? data : {}) as RawRecord
  const mouvements = asArray(
    pick<unknown>(record, ['mouvements', 'historique', 'movements', 'moves']),
  ).map(normalizeMouvement)
  const cumules = toNumber(pick<unknown>(record, ['points_cumules_total', 'points_cumules', 'total_earned']))
  const utilises = toNumber(
    pick<unknown>(record, ['points_utilises_total', 'points_utilises', 'total_spent']),
  )
  return {
    solde_points: toNumber(pick<unknown>(record, ['solde_points', 'solde', 'points', 'balance'])),
    points_cumules_total: cumules,
    points_utilises_total: utilises,
    programme: normalizeProgramme(pick<unknown>(record, ['programme', 'program'])),
    mouvements,
    recompenses: asArray(
      pick<unknown>(record, ['recompenses', 'catalogue', 'rewards', 'cadeaux']),
    ).map(normalizeRecompense),
  }
}

export async function getMyFidelite(): Promise<MyFidelite> {
  const { data } = await apiClient.get<unknown>('/clients/moi/fidelite/', {
    params: { no_pagination: true },
  })
  return normalizeFidelite(data)
}

export async function echangerRecompense(payload: EchangeRecompensePayload): Promise<void> {
  await apiClient.post('/clients/moi/fidelite/echanger/', payload)
}
