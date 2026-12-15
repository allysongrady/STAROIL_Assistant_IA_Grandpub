import { apiClient } from '@/lib'
import { getCurrentClientId } from '@/lib/current-client'
import { getProfilConsommation } from '../../profiles/consumption/services'
import {
  emptyVehiculeForm,
  type ProfilConsommation,
  type TypeCarburant,
  type Vehicule,
  type VehiculeFilters,
  type VehiculeFormValues,
} from '../types'

// Endpoints réels du backend (mêmes endpoints pour tous les profils client).
const BASE_VEHICULES = '/clients/vehicules/'
const BASE_PROFILS = '/clients/profils-consommation/'
const BASE_TYPES_CARBURANT = '/core/types-carburant/'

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

function toPayload(values: VehiculeFormValues): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    immatriculation: values.immatriculation.trim(),
    marque: values.marque?.trim() || null,
    modele: values.modele?.trim() || null,
    tag_qr: values.tag_qr?.trim() || null,
    annee_fabrication: values.annee_fabrication,
    type_carburant: values.type_carburant,
    est_actif: values.est_actif,
  }

  // Champs entreprise : omis quand le profil ne les gère pas, pour ne pas
  // envoyer de valeurs inconnues du backend particulier.
  if (values.profil !== undefined) payload.profil = values.profil || null
  if (values.dotation_volume !== undefined) {
    payload.dotation_volume = values.dotation_volume?.trim() || null
  }

  return payload
}

export async function listVehicules(filters: VehiculeFilters = {}): Promise<Paginated<Vehicule>> {
  const clientId = await getCurrentClientId()
  const { data } = await apiClient.get<Vehicule[] | Paginated<Vehicule>>(BASE_VEHICULES, {
    params: { ...filters, client: clientId },
  })
  return normalize<Vehicule>(data)
}

export async function getVehicule(id: string): Promise<Vehicule> {
  const { data } = await apiClient.get<Vehicule>(`${BASE_VEHICULES}${id}/`)
  return data
}

export async function createVehicule(values: VehiculeFormValues): Promise<Vehicule> {
  const clientId = await getCurrentClientId()
  const { data } = await apiClient.post<Vehicule>(BASE_VEHICULES, {
    ...toPayload(values),
    client: clientId,
  })
  return data
}

export async function updateVehicule(
  id: string,
  values: Partial<VehiculeFormValues>,
): Promise<Vehicule> {
  await getVehicule(id)
  const { data } = await apiClient.patch<Vehicule>(
    `${BASE_VEHICULES}${id}/`,
    toPayload({ ...emptyVehiculeForm, ...values }),
  )
  return data
}

/** Partie 3.4 : attribution (ou retrait) du profil de consommation d'un véhicule. */
export async function assignProfilConsommation(
  id: string,
  profilId: string | null,
): Promise<Vehicule> {
  const clientId = await getCurrentClientId()
  await getVehicule(id)
  if (profilId) {
    const profile = await getProfilConsommation(profilId)
    if (profile.client !== clientId) {
      throw new Error('Ce profil de consommation n’appartient pas à votre entreprise.')
    }
  }
  const { data } = await apiClient.patch<Vehicule>(`${BASE_VEHICULES}${id}/`, {
    profil: profilId,
  })
  return data
}

export async function deleteVehicule(id: string): Promise<void> {
  await getVehicule(id)
  await apiClient.delete(`${BASE_VEHICULES}${id}/`)
}

// Listes de référence du formulaire véhicule : réponses paginées {count, next, previous, results}.
export async function listTypesCarburant(): Promise<TypeCarburant[]> {
  const { data } = await apiClient.get<TypeCarburant[] | Paginated<TypeCarburant>>(
    BASE_TYPES_CARBURANT,
    { params: { page_size: 200, ordering: 'code' } },
  )
  return normalize<TypeCarburant>(data).results
}

export async function listProfilsConsommation(): Promise<ProfilConsommation[]> {
  const clientId = await getCurrentClientId()
  const { data } = await apiClient.get<ProfilConsommation[] | Paginated<ProfilConsommation>>(
    BASE_PROFILS,
    { params: { page_size: 200, est_actif: true, ordering: 'nom', client: clientId } },
  )
  return normalize<ProfilConsommation>(data).results.filter((profil) => profil.client === clientId)
}
