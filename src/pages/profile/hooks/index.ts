import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";
import type { AuthUser } from "@/pages/auth/login/types";
import { queryKeys } from "@/services/queries";
import { useAuthStore } from "@/store";
import {
  changePassword,
  removeCurrentUserPhoto,
  saveProfile,
  updateCurrentUserPhoto,
} from "../services";
import type { ChangePasswordValues, ProfileFormValues } from "../types";

// Mirrors the server response into the auth store and the `user` query so the
// top bar avatar and the profile page switch to the new photo right away.
function applyUserUpdate(client: QueryClient, user: AuthUser): void {
  client.setQueryData(queryKeys.user, user);
  useAuthStore.getState().setUser(user);
  void client.invalidateQueries({ queryKey: queryKeys.user });
}

// Updates the current user and refreshes the global auth store.
export function useUpdateProfile() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (values: ProfileFormValues) => saveProfile(values),
    onSuccess: (user) => {
      applyUserUpdate(client, user);
    },
  });
}

// Uploads the picked photo to the backend (profile photo persisted in database).
export function useUpdateProfilePhoto() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => updateCurrentUserPhoto(file),
    onSuccess: (user) => {
      applyUserUpdate(client, user);
    },
    onError: (error) => {
      // Surface the error so the caller can display it; the component also
      // catches it via mutateAsync, but this centralizes error telemetry.
      console.error('[useUpdateProfilePhoto] upload failed:', error);
    },
  });
}

// Deletes the stored profile photo from the backend.
export function useRemoveProfilePhoto() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => removeCurrentUserPhoto(),
    onSuccess: (user) => {
      applyUserUpdate(client, user);
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: ({
      userId,
      values,
    }: {
      userId: string;
      values: ChangePasswordValues;
    }) => changePassword(userId, values),
  });
}
