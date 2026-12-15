// Editable profile fields for the authenticated user.
export interface ProfileFormValues {
  firstName: string;
  lastName: string;
  email: string;
}

export interface ChangePasswordValues {
  oldPassword: string;
  newPassword: string;
}
