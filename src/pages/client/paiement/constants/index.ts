export const PAIEMENTS_BASE_PATH = '/finance/paiements'

export function referentielDisplay(item: { code?: string | null; description?: string | null; libelle?: string | null; symbole?: string | null } | null | undefined): string {
  if (!item) return ''
  return String(item.code ?? item.libelle ?? item.description ?? item.symbole ?? '').trim()
}
