const TYPE_KEYS: Record<string, string> = {
  incident: 'technique',
}

export function incidentTypeKey(type?: string | null): string | null {
  if (!type) return null
  const normalized = type === type.toUpperCase() ? type.toLowerCase() : type
  return TYPE_KEYS[normalized] ?? normalized
}
