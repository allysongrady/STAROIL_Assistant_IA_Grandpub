import { apiClient } from '@/lib'
import { getCurrentClientId } from '@/lib/current-client'
import {
  emptyConducteurForm,
  type Conducteur,
  type ConducteurFilters,
  type ConducteurFormValues,
  type PaginatedConducteurs,
} from '../types'

const BASE_CONDUCTEURS = '/clients/conducteurs/'

interface Paginated<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

function normalize<T>(data: T[] | Paginated<T>): PaginatedConducteurs {
  if (Array.isArray(data)) {
    return { count: data.length, next: null, previous: null, results: data as never }
  }
  return data as PaginatedConducteurs
}

function toPayload(values: ConducteurFormValues): Record<string, unknown> {
  return {
    nom: values.nom.trim(),
    prenom: values.prenom?.trim() || null,
    telephone: values.telephone?.trim() || null,
    email: values.email?.trim() || null,
    numero_permis: values.numero_permis?.trim() || null,
    // UUID accepté depuis le correctif backend (`vehicule` est passé en
    // PrimaryKeyRelatedField sur POST/PATCH /clients/conducteurs/, vérifié
    // dans le swagger apps.mediabox.bi:11157).
    vehicule: values.vehicule || null,
    est_actif: values.est_actif,
  }
}

export async function listConducteurs(
  filters: ConducteurFilters = {},
): Promise<PaginatedConducteurs> {
  const clientId = await getCurrentClientId()
  const { data } = await apiClient.get<Conducteur[] | Paginated<Conducteur>>(BASE_CONDUCTEURS, {
    params: { ...filters, client: clientId },
  })
  return normalize<Conducteur>(data)
}

export async function getConducteur(id: string): Promise<Conducteur> {
  const { data } = await apiClient.get<Conducteur>(`${BASE_CONDUCTEURS}${id}/`)
  return data
}

export async function createConducteur(values: ConducteurFormValues): Promise<Conducteur> {
  const clientId = await getCurrentClientId()
  const { data } = await apiClient.post<Conducteur>(
    BASE_CONDUCTEURS,
    { ...toPayload(values), client: clientId },
  )
  return data
}

export async function updateConducteur(
  id: string,
  values: Partial<ConducteurFormValues>,
): Promise<Conducteur> {
  await getConducteur(id)
  const { data } = await apiClient.patch<Conducteur>(
    `${BASE_CONDUCTEURS}${id}/`,
    toPayload({ ...emptyConducteurForm, ...values }),
  )
  return data
}

// Second appel effectué après la création d'une affectation : PATCH du
// conducteur avec le véhicule affecté (l'UUID est accepté depuis le correctif
// backend), puis revalidation de la liste Conducteurs par l'appelant.
// Le backend synchronise déjà `conducteur.vehicule` à la création de
// l'affectation : ce PATCH garantit que la donnée et le refetch sont alignés.
export async function syncConducteur(id: string, vehiculeId?: string | null): Promise<void> {
  await apiClient.patch(`${BASE_CONDUCTEURS}${id}/`, vehiculeId ? { vehicule: vehiculeId } : {})
}

export async function deleteConducteur(id: string): Promise<void> {
  await getConducteur(id)
  await apiClient.delete(`${BASE_CONDUCTEURS}${id}/`)
}
