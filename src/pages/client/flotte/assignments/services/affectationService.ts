import { apiClient } from '@/lib'
import { getCurrentClientId } from '@/lib/current-client'
import { getConducteur } from '@/pages/client/flotte/drivers/services'
import { getVehicule } from '@/pages/client/flotte/vehicles/services'
import {
  emptyAffectationForm,
  type AffectationConducteur,
  type AffectationFilters,
  type AffectationFormValues,
} from '../types'

const BASE_AFFECTATIONS = '/clients/affectations/'

interface Paginated<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

function normalize<T>(data: T[] | Paginated<T>): Paginated<T> {
  if (Array.isArray(data)) {
    return { count: data.length, next: null, previous: null, results: data }
  }
  return data
}

function toPayload(values: AffectationFormValues): Record<string, unknown> {
  return {
    conducteur: values.conducteur,
    vehicule: values.vehicule,
    date_debut: values.date_debut || null,
    date_fin: values.date_fin || null,
    est_principal: values.est_principal,
  }
}

export async function listAffectations(
  filters: AffectationFilters = {},
): Promise<Paginated<AffectationConducteur>> {
  // L'endpoint /clients/affectations/ n'est pas scopé "moi" : sans ce filtre il
  // renvoie aussi les affectations des autres clients.
  const clientId = await getCurrentClientId()
  const { data } = await apiClient.get<
    AffectationConducteur[] | Paginated<AffectationConducteur>
  >(BASE_AFFECTATIONS, { params: { ...filters, client: clientId } })
  return normalize(data)
}

export async function getAffectation(id: number): Promise<AffectationConducteur> {
  const { data } = await apiClient.get<AffectationConducteur>(`${BASE_AFFECTATIONS}${id}/`)
  await Promise.all([getConducteur(data.conducteur), getVehicule(data.vehicule)])
  return data
}

export async function createAffectation(
  values: AffectationFormValues,
): Promise<AffectationConducteur> {
  await Promise.all([getConducteur(values.conducteur), getVehicule(values.vehicule)])
  const { data } = await apiClient.post<AffectationConducteur>(BASE_AFFECTATIONS, toPayload(values))
  await Promise.all([getConducteur(data.conducteur), getVehicule(data.vehicule)])
  return data
}

export async function updateAffectation(
  id: number,
  values: Partial<AffectationFormValues>,
): Promise<AffectationConducteur> {
  await getAffectation(id)
  if (values.conducteur) await getConducteur(values.conducteur)
  if (values.vehicule) await getVehicule(values.vehicule)
  const { data } = await apiClient.patch<AffectationConducteur>(
    `${BASE_AFFECTATIONS}${id}/`,
    toPayload({ ...emptyAffectationForm, ...values }),
  )
  await Promise.all([getConducteur(data.conducteur), getVehicule(data.vehicule)])
  return data
}

export async function deleteAffectation(id: number): Promise<void> {
  await getAffectation(id)
  await apiClient.delete(`${BASE_AFFECTATIONS}${id}/`)
}