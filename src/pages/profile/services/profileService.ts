/**
 
 *  L'implémentation d'origine de ce service a été perdue lors du déplacement
 *  des dossiers (le fichier n'était suivi par aucun commit Git).
 *
 *  Le contrat HTTP ci-dessous a été reconstitué à partir des endpoints déjà
 *  utilisés par `authService.ts` (PATCH /authentication/users/{id}/) et du
 *  bundle de production. À vérifier dès que l'original sera retrouvé.
 */
import { apiClient } from '@/lib'
import {
  getCurrentUser,
  removeCurrentUserPhoto,
  updateCurrentUser,
  updateCurrentUserPhoto,
} from '@/pages/auth/login/services'
import type { AuthUser } from '@/pages/auth/login/types'
import type { ChangePasswordValues, ProfileFormValues } from '../types'

// Identity endpoints of the profile feature. The writable user fields travel
// through PATCH /authentication/users/{id}/ (same serializer as the auth
// module), the photo through the same route in multipart/form-data.
export function saveProfile(values: ProfileFormValues): Promise<AuthUser> {
  return updateCurrentUser(values)
}

export { updateCurrentUserPhoto, removeCurrentUserPhoto }

export async function changePassword(
  userId: string,
  values: ChangePasswordValues,
): Promise<AuthUser> {
  await apiClient.post(`/authentication/users/${userId}/change-password/`, {
    old_password: values.oldPassword,
    new_password: values.newPassword,
  })

  // Re-read the user so the caller (and the auth store) sees the fresh state.
  return getCurrentUser()
}
