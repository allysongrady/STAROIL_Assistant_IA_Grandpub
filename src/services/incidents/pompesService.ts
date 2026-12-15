// Pompes d'une station, pour la branche « incident technique ».
//
// Le référentiel est normalisé de façon tolérante : selon le backend, une
// pompe peut être exposée avec `numero`, `numero_pompe`, `code` ou `label`.
// En l'absence de données, la liste est vide et l'UI affiche un repli clair.
import { apiClient } from '@/lib'
import type { PompeOption } from './types'

interface RawPompe {
  id?: string | number
  numero?: string | number
  numero_pompe?: string | number
  code?: string | number
  label?: string
  libelle?: string
  name?: string
  station?: string | number
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function unwrap(data: unknown): RawPompe[] {
  const list = Array.isArray(data)
    ? data
    : isRecord(data)
      ? data.results ?? data.data ?? data.items
      : []
  return Array.isArray(list) ? (list.filter(isRecord) as RawPompe[]) : []
}

function toPompe(raw: RawPompe, requestedStation: string): PompeOption | null {
  const id = raw.id ?? raw.numero ?? raw.numero_pompe ?? raw.code
  if (id === undefined || id === null || id === '') return null

  const label =
    firstString(raw.label, raw.libelle, raw.name) ||
    firstString(raw.numero, raw.numero_pompe, raw.code) ||
    `Pompe ${id}`

  return {
    id: String(id),
    label,
    station: firstString(raw.station) || requestedStation,
  }
}

function firstString(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim()
    if (typeof value === 'number') return String(value)
  }
  return ''
}

export async function listPompesByStation(stationId: string): Promise<PompeOption[]> {
  if (!stationId.trim()) return []

  const { data } = await apiClient.get<unknown>('/reseau/pompes/', {
    params: { station: stationId, no_pagination: true },
  })

  return unwrap(data)
    .map((raw) => toPompe(raw, stationId))
    .filter((pompe): pompe is PompeOption => pompe !== null)
}
