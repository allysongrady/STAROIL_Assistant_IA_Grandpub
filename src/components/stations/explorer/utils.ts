// Helpers partagés de l'explorateur de stations (slug, nom court,
// horaires, distance). Aucune donnée : purs calculs sur `Station`.
import type { Station } from '@/types'

export interface ExplorerLocation {
  lat: number
  lng: number
}

export function slugify(name: string): string {
  return name
    .replace(/^STAR OIL\s+/i, '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/** Nom d'affichage sans le préfixe réseau (ex. « Dakar Centre »). */
export function shortName(name: string): string {
  return name.replace(/^STAR OIL\s+/i, '').trim() || name
}

export function formatDecimal(value: number, locale = 'fr-FR'): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value)
}

export function uniqueCities(stations: Station[]): string[] {
  return [...new Set(stations.map((station) => station.city.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b))
}

export function matchesQuery(station: Station, query: string): boolean {
  const term = query.trim().toLocaleLowerCase()
  if (!term) return true
  return [station.name, station.city, station.address, station.code ?? '', ...station.services]
    .some((value) => value.toLocaleLowerCase().includes(term))
}

export function splitHours(hours: string): { open: string; close: string } | null {
  const parts = hours.split(/–|-/).map((part) => part.trim())
  if (parts.length !== 2 || !/^\d{1,2}:\d{2}$/.test(parts[0]) || !/^\d{1,2}:\d{2}$/.test(parts[1])) {
    return null
  }
  return { open: parts[0], close: parts[1] }
}

export function haversineKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const rad = (d: number) => (d * Math.PI) / 180
  const dLat = rad(bLat - aLat)
  const dLng = rad(bLng - aLng)
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(dLng / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}

/** Plus petite heure d'ouverture parmi des stations (HH:MM), sinon null. */
export function earliestOpening(stations: Station[]): string | null {
  let best: string | null = null
  for (const station of stations) {
    const parsed = splitHours(station.hours)
    if (!parsed) continue
    if (best === null || parsed.open < best) best = parsed.open
  }
  return best
}
