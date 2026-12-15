// Utility helpers: formatting for money, dates, volumes and phone numbers.
export function formatMontantXOF(amount: number): string {
  return `${new Intl.NumberFormat('fr-FR').format(amount)} XOF`
}

export function formatAmountWithCurrency(amount: number, currency = 'BIF'): string {
  return `${new Intl.NumberFormat('fr-FR').format(amount)} ${currency}`
}

export function formatMontantBIF(amount: number): string {
  return formatAmountWithCurrency(amount, 'BIF')
}

export function parseAmountInput(value: string): number | null {
  const normalized = value.trim().replace(/\s/g, '').replace(/,/g, '.')
  if (!normalized) return null
  const parsed = Number(normalized)
  return Number.isFinite(parsed) ? parsed : null
}

export function formatAmountInput(value: string, _currency?: string): string {
  const parsed = parseAmountInput(value.replace(/[^\d,.-]/g, ''))
  return parsed === null ? value : new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(parsed)
}

export function formatDate(date: string | Date): string {
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date))
}

export function formatDateTime(date: string | Date): string {
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date))
}

export function formatVolume(volume: number): string {
  return `${new Intl.NumberFormat('fr-FR').format(volume)} L`
}

// Initials displayed by the avatar fallback when no photo is set.
export function formatUserInitials(
  firstName?: string | null,
  lastName?: string | null,
): string {
  return `${firstName?.trim().charAt(0) ?? ''}${lastName?.trim().charAt(0) ?? ''}`.toUpperCase()
}

export function formatPoints(points: number): string {
  return new Intl.NumberFormat('fr-FR').format(points)
}
