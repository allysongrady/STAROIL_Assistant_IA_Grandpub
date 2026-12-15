// Topbar global search: uses dynamic search endpoint /api/v1/recherche/
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import {
  Building2,
  CreditCard,
  FileText,
  Fuel,
  MapPin,
  MessageSquareWarning,
  Search,
  ShoppingCart,
  Truck,
  User,
  Users,
  X,
} from 'lucide-react'
import { ROUTE_PATHS } from '@/routes/routes'
import { useClientPaths, type ClientPaths } from '@/hooks'
import { cn } from '@/lib/utils'
import { apiClient } from '@/lib/api-client'

const GROUP_LIMIT = 6

interface SearchHit {
  id: string
  label: string
  hint: string
  group: string
  to: string
}

interface GlobalSearchResult {
  application?: string | null
  modele?: string | null
  pk?: string | number | null
  data?: Record<string, any> | null
}

interface GlobalSearchProps {
  autoFocus?: boolean
  onNavigate?: () => void
  className?: string
}

function getResultLabel(item: GlobalSearchResult): string {
  const data = (item.data && typeof item.data === 'object') ? item.data : {}
  const candidates = [
    data.nom_complet,
    data.nom,
    data.prenom ? `${data.prenom} ${data.nom || ''}`.trim() : null,
    data.raison_sociale,
    data.name,
    data.full_name,
    data.display_name,
    data.station_name,
    data.nom_station,
    data.immatriculation,
    data.numero_unique,
    data.reference,
    data.numero_commande,
    data.numero,
    data.commande_numero,
    data.ref_commande,
    data.objet,
    data.object,
    data.libelle,
    data.intitule,
    data.titre,
    data.description,
    data.code,
    data.email,
    data.telephone,
    data.client_name,
    data.marchand_nom,
  ]
  for (const c of candidates) {
    if (typeof c === 'string' && c.trim()) return c.trim()
    if (typeof c === 'number') return String(c)
  }
  // Try nested objects
  if (data.client && typeof data.client === 'object') {
    const c = data.client
    const clientName = c.nom_complet || c.nom || c.raison_sociale || c.name
    if (typeof clientName === 'string' && clientName.trim()) return clientName.trim()
  }
  if (data.user && typeof data.user === 'object') {
    const u = data.user
    const userName = u.nom_complet || u.nom || u.name || u.email
    if (typeof userName === 'string' && userName.trim()) return userName.trim()
  }
  if (data.station && typeof data.station === 'object') {
    const s = data.station
    const stationName = s.nom || s.name || s.station_name
    if (typeof stationName === 'string' && stationName.trim()) return stationName.trim()
  }
  if (item.pk) return String(item.pk)
  // Last resort - look for any string value that's not an id
  for (const key of Object.keys(data)) {
    const v = (data as any)[key]
    if (typeof v === 'string' && v.trim() && v.length > 2 && !/^[0-9a-f]{8}-[0-9a-f-]+$/i.test(v)) {
      return v.trim()
    }
  }
  return '-'
}

function getResultHint(item: GlobalSearchResult): string {
  const data = (item.data && typeof item.data === 'object') ? item.data : {}
  const label = getResultLabel(item)
  const candidates = [
    data.reference,
    data.numero_commande,
    data.numero,
    data.commande_numero,
    data.ref_commande,
    data.numero_support,
    data.numero_unique,
    data.immatriculation,
    data.email,
    data.telephone,
    data.ville,
    data.adresse,
    data.statut,
    data.status,
    data.date_creation,
    data.created_at,
  ]
  for (const c of candidates) {
    if (typeof c === 'string' && c.trim() && c.trim() !== label) return c.trim()
    if (typeof c === 'number') return String(c)
  }
  if (item.pk && label !== String(item.pk)) return String(item.pk)
  return ''
}

function mapResultToRoute(item: GlobalSearchResult, paths: ClientPaths): string | null {
  const app = (item.application || '').toLowerCase()
  const modele = (item.modele || '').toLowerCase()

  // Transactions / ventes
  if (app.includes('transaction') || modele.includes('transaction') || modele.includes('vente')) {
    return paths.transactions ?? paths.dashboard
  }
  // Reclamations
  if (app.includes('reclamation') || modele.includes('reclamation') || modele.includes('claim')) {
    return paths.incidents ?? paths.dashboard
  }
  // Vehicules / flotte
  if (app.includes('vehicule') || modele.includes('vehicule') || modele.includes('vehicle') || modele.includes('flotte')) {
    return paths.flotteVehicules ?? paths.flotte ?? paths.dashboard
  }
  // Cards / supports
  if (app.includes('carte') || modele.includes('carte') || modele.includes('support') || modele.includes('badge')) {
    return paths.supports ?? paths.dashboard
  }
  // Stations
  if (app.includes('station') || modele.includes('station')) {
    return paths.stations ?? ROUTE_PATHS.stations
  }
  // Clients / utilisateurs
  if (app.includes('client') || modele.includes('client') || app.includes('user') || modele.includes('user') || app.includes('utilisateur')) {
    return paths.autorisations ?? paths.dashboard
  }
  // Commandes
  if (app.includes('commande') || modele.includes('commande') || modele.includes('order')) {
    return paths.commandes ?? paths.dashboard
  }
  // Default fallbacks
  if (modele.includes('entreprise') || app.includes('entreprise')) {
    return paths.dashboard
  }

  return null
}

function getGroupForResult(item: GlobalSearchResult, t: any): { group: string; icon: any; tone: string } {
  const app = (item.application || '').toLowerCase()
  const modele = (item.modele || '').toLowerCase()

  if (app.includes('transaction') || modele.includes('transaction') || modele.includes('vente')) {
    return { group: t('layout.searchTransactions') || 'Transactions', icon: Fuel, tone: 'bg-[#5b1a92]/10 text-[#5b1a92] dark:text-[#a969d5]' }
  }
  if (app.includes('carte') || modele.includes('carte') || modele.includes('support') || modele.includes('badge')) {
    return { group: t('layout.searchCards') || 'Cartes', icon: CreditCard, tone: 'bg-[#ff4b00]/10 text-[#d83f00] dark:text-[#ff6a2b]' }
  }
  if (app.includes('reclamation') || modele.includes('reclamation') || modele.includes('claim')) {
    return { group: t('layout.searchClaims') || 'Réclamations', icon: MessageSquareWarning, tone: 'bg-[#c50063]/10 text-[#c50063] dark:text-[#ef4b98]' }
  }
  if (app.includes('vehicule') || modele.includes('vehicule') || modele.includes('vehicle') || modele.includes('flotte')) {
    return { group: t('layout.searchVehicles') || 'Véhicules', icon: Truck, tone: 'bg-[#9a56c4]/10 text-[#5b1a92] dark:text-[#c18be3]' }
  }
  if (app.includes('station') || modele.includes('station')) {
    return { group: 'Stations', icon: MapPin, tone: 'bg-[#1a9d49]/10 text-[#1a9d49] dark:text-[#3ddc84]' }
  }
  if (app.includes('client') || modele.includes('client')) {
    return { group: 'Clients', icon: Users, tone: 'bg-[#0066cc]/10 text-[#0066cc] dark:text-[#3399ff]' }
  }
  if (app.includes('user') || modele.includes('user') || app.includes('utilisateur') || modele.includes('utilisateur')) {
    return { group: 'Utilisateurs', icon: User, tone: 'bg-[#666666]/10 text-[#666666] dark:text-[#999999]' }
  }
  if (app.includes('entreprise') || modele.includes('entreprise')) {
    return { group: 'Entreprises', icon: Building2, tone: 'bg-[#5b1a92]/10 text-[#5b1a92] dark:text-[#a969d5]' }
  }
  if (app.includes('commande') || modele.includes('commande') || modele.includes('order')) {
    return { group: 'Commandes', icon: ShoppingCart, tone: 'bg-[#ff4b00]/10 text-[#d83f00] dark:text-[#ff6a2b]' }
  }
  return { group: 'Résultats', icon: FileText, tone: 'bg-[#666666]/10 text-[#666666] dark:text-[#999999]' }
}

export function GlobalSearch({ autoFocus, onNavigate, className }: GlobalSearchProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const paths = useClientPaths()
  const [term, setTerm] = useState('')
  const [open, setOpen] = useState(false)
  const [results, setResults] = useState<GlobalSearchResult[]>([])
  const [, setLoading] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Close on outside click or Escape.
  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  useEffect(() => {
    const q = term.trim()
    if (debounceRef.current) {
      clearTimeout(debounceRef.current)
    }
    if (q.length === 0) {
      setResults([])
      setLoading(false)
      return
    }
    setLoading(true)
    debounceRef.current = setTimeout(async () => {
      try {
        const response = await apiClient.get<any>('/recherche/', { params: { q } })
        const data = response.data
        let items: GlobalSearchResult[] = []
        if (Array.isArray(data)) {
          items = data
        } else if (data && Array.isArray((data as any).results)) {
          items = (data as any).results
        } else if (data && Array.isArray((data as any).items)) {
          items = (data as any).items
        } else if (data && typeof data === 'object') {
          // Try to find any array in the response
          for (const key of Object.keys(data)) {
            if (Array.isArray((data as any)[key])) {
              items = (data as any)[key]
              break
            }
          }
        }
        setResults(items.slice(0, 20))
      } catch (error) {
        setResults([])
      } finally {
        setLoading(false)
      }
    }, 300)

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current)
      }
    }
  }, [term])

  const groups = useMemo(() => {
    const groupMap = new Map<string, { icon: any; tone: string; hits: SearchHit[] }>()
    for (const item of results) {
      const to = mapResultToRoute(item, paths)
      if (!to) continue
      const label = getResultLabel(item)
      const hint = getResultHint(item)
      const meta = getGroupForResult(item, t)
      const hit: SearchHit = {
        id: `${item.application || ''}-${item.modele || ''}-${item.pk || label}`,
        label,
        hint,
        group: meta.group,
        to,
      }
      if (!groupMap.has(meta.group)) {
        groupMap.set(meta.group, { icon: meta.icon, tone: meta.tone, hits: [] })
      }
      const g = groupMap.get(meta.group)!
      if (g.hits.length < GROUP_LIMIT) {
        g.hits.push(hit)
      }
    }
    return Array.from(groupMap.values()).filter((group) => group.hits.length > 0)
  }, [results, t, paths])

  const hitCount = groups.reduce((sum, group) => sum + group.hits.length, 0)

  const goTo = (to: string) => {
    setOpen(false)
    setTerm('')
    setResults([])
    onNavigate?.()
    navigate(to)
  }

  return (
    <div ref={rootRef} className={cn('relative', className)}>
      <div
        className={cn(
          'bg-muted/60 flex h-10 items-center gap-2 rounded-xl border border-transparent px-3 transition-colors',
          'focus-within:border-[#5b1a92] focus-within:bg-card focus-within:ring-[#5b1a92]/25 focus-within:ring-4',
        )}
      >
        <Search className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
        <input
          ref={inputRef}
          type="search"
          value={term}
          autoFocus={autoFocus}
          onChange={(event) => {
            setTerm(event.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          placeholder={t('layout.searchPlaceholder')}
          aria-label={t('layout.openSearch')}
          className="placeholder:text-muted-foreground min-w-0 flex-1 bg-transparent text-sm outline-none"
        />
        {term && (
          <button
            type="button"
            aria-label={t('common.cancel')}
            onClick={() => {
              setTerm('')
              inputRef.current?.focus()
            }}
            className="text-muted-foreground hover:text-foreground rounded-md p-0.5 transition-colors"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {open && (
        <div className="bg-card absolute left-0 right-0 top-full z-50 mt-2 max-h-80 overflow-y-auto rounded-xl border p-1.5 shadow-lg">
          {term.trim().length === 0 ? (
            <p className="text-muted-foreground px-3 py-6 text-center text-xs">
              {t('layout.searchHint')}
            </p>
          ) : hitCount === 0 ? (
            <p className="text-muted-foreground px-3 py-6 text-center text-xs">
              {t('layout.searchNoResults')}
            </p>
          ) : (
            groups.map((group) => {
              const Icon = group.icon
              return (
                <div key={group.hits[0].group} className="mb-1 last:mb-0">
                  <p className="text-muted-foreground px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider">
                    {group.hits[0].group}
                  </p>
                  <ul>
                    {group.hits.map((hit) => (
                      <li key={hit.id}>
                        <button
                          type="button"
                          onClick={() => goTo(hit.to)}
                          className="hover:bg-accent flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left transition-colors"
                        >
                          <span
                            className={cn(
                              'flex size-7 shrink-0 items-center justify-center rounded-md',
                              group.tone,
                            )}
                          >
                            <Icon className="size-3.5" aria-hidden="true" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium">{hit.label}</span>
                            <span className="text-muted-foreground block truncate text-xs">
                              {hit.hint}
                            </span>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })
          )}
        </div>
      )}
    </div>
  )
}
