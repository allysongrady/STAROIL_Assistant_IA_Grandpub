// Règles de pièce jointe, affichées telles quelles dans le formulaire et
// appliquées par le schéma de validation.
export const ACCEPTED_FILE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
] as const

export const ACCEPTED_FILE_EXTENSIONS = '.jpg,.jpeg,.png,.webp,.pdf'

export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024

/** Libellé court affiché sous le sélecteur de fichier. */
export const FILE_HINT =
  'JPG, PNG, WEBP ou PDF · 5 Mo maximum · un seul fichier'

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} Mo`
}
