import { apiClient } from './api-client'
import { useAuthStore } from '@/store'

interface ApiCurrentUser {
  client:
    | string
    | {
        id: string
        type_client?: number
        type_client_display?: string
      }
    | null
  client_display: string | null
}

function extractClientId(client:
  | string
  | {
      id: string
      type_client?: number
      type_client_display?: string
    }
  | null): string | null {
  if (typeof client === 'string') return client
  if (client && typeof client === 'object') return client.id ?? null
  return null
}

export async function getCurrentClientId(): Promise<string> {
  const currentUser = useAuthStore.getState().user
  if (currentUser?.clientId) return currentUser.clientId

  // `expand=client` is mandatory: the backend only exposes `client.type_client`
  // (the numeric code that decides enterprise vs particulier space) when this
  // parameter is present. Without it, `client` is just a UUID string or absent.
  const { data } = await apiClient.get<ApiCurrentUser>(
    '/authentication/users/me/?expand=client'
  )
  if (!data.client) {
    throw new Error('Le compte connecté n\'est rattaché à aucun client.')
  }

  const clientId = extractClientId(data.client) as string

  if (currentUser) {
    useAuthStore.getState().setUser({
      ...currentUser,
      clientId,
      clientDisplay: data.client_display,
    })
  }

  return clientId
}