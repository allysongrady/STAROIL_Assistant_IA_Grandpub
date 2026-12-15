// Stations du réseau (espace client).
//
// Endpoints :
//   GET /reseau/stations/   liste des stations du réseau
//
// `apiClient` préfixe déjà avec /api/v1 (voir config/env), d'où le chemin
// relatif ci-dessous.
import { apiClient } from '@/lib'
import type { PaymentMethod, Station } from '@/types'

// Forme brute renvoyée par le backend (DRF) — tolérante : les noms exacts
// (nom vs name, ville vs city, latitude vs lat, est_ouverte vs openNow, …)
// sont normalisés dans `toStation`, comme pour les notifications.
interface RawStation {
  id: string | number
  code_station?: string | null
  code?: string | null
  nom?: string | null
  name?: string | null
  libelle?: string | null
  ville?: string | null
  city?: string | null
  adresse?: string | null
  address?: string | null
  province_id?: number | string | null
  commune_id?: number | string | null
  localite_id?: number | string | null
  telephone?: string | null
  phone?: string | null
  tel?: string | null
  phone_number?: string | null
  email?: string | null
  mail?: string | null
  horaires?: string | null
  hours?: string | null
  heures_ouverture?: string | null
  latitude?: number | string | null
  lat?: number | string | null
  longitude?: number | string | null
  lng?: number | string | null
  est_actif?: boolean | null
  is_active?: boolean | null
  mode_degrade_actif?: boolean | null
  degraded_mode?: boolean | null
  est_ouverte?: boolean | null
  ouverte?: boolean | null
  is_open?: boolean | null
  openNow?: boolean | null
  services?: unknown
}

const PAYMENT_METHODS: PaymentMethod[] = ['carte', 'ticket', 'wave', 'orange-money', 'especes']

function toFiniteNumber(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

// L'endpoint /reseau/stations/ ne renvoie ni ville ni adresse : seule une
// clé `province_id` est présente. Les identifiants correspondent à ceux de
// /localisation/syst_region/ (voir schéma OpenAPI) : on les résout ici en
// libellés de région, sans inventer de données.
const REGION_BY_ID: Record<number, string> = {
  1: 'Dakar',
  2: 'Diourbel',
  3: 'Fatick',
  4: 'Kaffrine',
  5: 'Kaolack',
  6: 'Kédougou',
  7: 'Kolda',
  8: 'Louga',
  9: 'Matam',
  10: 'Saint-Louis',
  11: 'Sédhiou',
  12: 'Tambacounda',
  13: 'Thiès',
  14: 'Ziguinchor',
}

function toStation(raw: RawStation): Station | null {
  const lat = toFiniteNumber(raw.latitude ?? raw.lat)
  const lng = toFiniteNumber(raw.longitude ?? raw.lng)
  // Sans coordonnées valides, aucun repère ne peut être tracé : la station
  // est écartée ici plutôt que de faire planter la carte (NaN contagieux).
  if (lat === null || lng === null) {
    console.warn('Station ignorée (coordonnées invalides) :', raw.id)
    return null
  }
  // L'API ne renvoie pas encore ces champs : on ne les invente pas, l'UI
  // affiche alors « Horaires non communiqués » / « Services non renseignés ».
  const services: PaymentMethod[] = Array.isArray(raw.services) && raw.services.length > 0
    ? raw.services.filter((s): s is PaymentMethod => PAYMENT_METHODS.includes(s as PaymentMethod))
    : []

  const name = raw.nom ?? raw.name ?? raw.libelle ?? 'Station STAR OIL'
  const provinceId = toFiniteNumber(raw.province_id)
  const city = raw.ville ?? raw.city ?? (provinceId !== null ? REGION_BY_ID[provinceId] ?? '' : '')
  // Pas d'adresse dans la réponse : on laisse vide plutôt que de répéter
  // « nom, ville » (l'UI affiche déjà le nom de la station juste au-dessus).
  const address = raw.adresse ?? raw.address ?? ''
  const phone = raw.telephone ?? raw.phone ?? raw.tel ?? raw.phone_number ?? ''
  const hours = raw.horaires ?? raw.hours ?? raw.heures_ouverture ?? ''
  const openNow = raw.est_ouverte ?? raw.ouverte ?? raw.is_open ?? raw.openNow ?? (raw.est_actif !== false)

  return {
    id: String(raw.id),
    name,
    city,
    address,
    phone,
    hours,
    openNow,
    services,
    lat,
    lng,
    code: raw.code_station ?? raw.code ?? undefined,
    email: raw.email ?? raw.mail ?? undefined,
    isActive: raw.est_actif ?? raw.is_active ?? true,
    degradedMode: raw.mode_degrade_actif ?? raw.degraded_mode ?? false,
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

type RawStationList = RawStation[] | Record<string, unknown>

function unwrapList(data: RawStationList): RawStation[] {
  const pick = (value: unknown): RawStation[] =>
    Array.isArray(value) ? (value.filter(isRecord) as unknown as RawStation[]) : []
  if (Array.isArray(data)) return pick(data)
  if (!isRecord(data)) return []
  return pick(data.results ?? data.data ?? data.items)
}

export async function listReseauStations(): Promise<Station[]> {
  const { data } = await apiClient.get<RawStationList>('/reseau/stations/', {
    params: { no_pagination: true },
  })
  return unwrapList(data)
    .map(toStation)
    .filter((station): station is Station => station !== null)
}
