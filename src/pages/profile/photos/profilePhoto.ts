import { useMemo } from "react";
import { env } from "@/config";
import type { AuthUser } from "@/pages/auth/login/types";

// Profile photo store â€” backed by the database.
//
// The picture is an ImageField on the User model: it is uploaded with
// PATCH /authentication/users/{id}/ (multipart/form-data) and read back on
// `/authentication/users/me/`, which maps it onto `AuthUser.photo`.
// Both the profile page and the top bar avatar read it from there, so this
// module only turns the stored value into a URL the browser can load.

// Django REST serves uploads from the site root while the API is mounted under
// `/api/v1`, so relative media paths are resolved against the API origin.
const API_ORIGIN = env.apiBaseUrl.replace(/\/api\/v\d+\/?$/, "").replace(/\/+$/, "");

const ABSOLUTE_URL_PATTERN = /^(?:https?:|data:|blob:)/i;

export function resolveProfilePhotoUrl(
  photo: string | null | undefined,
): string | null {
  const value = photo?.trim();
  if (!value) return null;
  if (ABSOLUTE_URL_PATTERN.test(value)) return value;
  return `${API_ORIGIN}/${value.replace(/^\/+/, "")}`;
}

// Returns the displayable photo of the given user, or null when the account has
// no picture â€” callers then render the initials fallback.
export function useProfilePhoto(user: AuthUser | null | undefined): string | null {
  const photo = user?.photo ?? null;
  return useMemo(() => resolveProfilePhotoUrl(photo), [photo]);
}
