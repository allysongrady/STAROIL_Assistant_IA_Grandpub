// Profils de consommation (Partie 3, lecture seule) : configurés par STAR OIL,
// le client les consulte et les attribue à ses véhicules.
import { useState } from 'react'
import { Eye } from 'lucide-react'
import { ReusableTable, type ReusableTableColumn } from '@/components/shared'
import { DetailModal } from '@/components/common'
import { Badge } from '@/components/ui/badge'
import { useListParams } from '@/hooks'
import { useProfilConsommationList } from '../hooks'
import { ProfilConsommationDetailPage } from './ProfilConsommationDetailPage'
import type { ProfilConsommation } from '../types'

// API weekdays: 1 = lundi … 7 = dimanche.
const JOURS_LETTRES: Record<number, string> = {
  1: 'L',
  2: 'M',
  3: 'M',
  4: 'J',
  5: 'V',
  6: 'S',
  7: 'D',
}

const JOURS_NOMS: Record<string, string> = {
  lundi: 'L',
  mardi: 'M',
  mercredi: 'M',
  jeudi: 'J',
  vendredi: 'V',
  samedi: 'S',
  dimanche: 'D',
}

/** `500.00` → `500L` (volume only, no cap type). */
function formatPlafond(value: unknown): string {
  if (value == null || value === '') return '—'
  const volume = Number(value)
  if (!Number.isFinite(volume)) return String(value)
  return `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(volume)}L`
}

/** Weekdays as compact letters, e.g. `LMMJVSD`. */
function formatJours(value: unknown): string[] {
  const jours = Array.isArray(value)
    ? value
    : typeof value === 'string'
      ? value.split(',').map((jour) => jour.trim()).filter(Boolean)
      : []

  if (jours.length === 0) return ['Tous']

  return jours.map((jour) => {
    if (typeof jour === 'number' || /^\d+$/.test(String(jour))) {
      return JOURS_LETTRES[Number(jour)] ?? String(jour)
    }

    const name = String(jour).trim().toLowerCase()
    return JOURS_NOMS[name] ?? String(jour).charAt(0).toUpperCase()
  })
}

function formatHoraire(debut: unknown, fin: unknown): string {
  if (!debut && !fin) return '24h/24'
  const debutLabel = typeof debut === 'string' ? debut.slice(0, 5) : '00:00'
  const finLabel = typeof fin === 'string' ? fin.slice(0, 5) : '23:59'
  return `${debutLabel} — ${finLabel}`
}

export function ProfilsConsommationPage() {
  const [detailId, setDetailId] = useState<string | null>(null)
  const { page, pageSize, search, setSearch, sort, setSort, resetPage, setPage, setPageSize } =
    useListParams<Record<string, never>>({})

  const { data, isLoading, isError, refetch } = useProfilConsommationList({
    search: search.trim() || undefined,
    ordering: sort,
    page,
    page_size: pageSize,
  })

  const [showAll] = useState(true)
  const profils = (Array.isArray(data?.results) ? data.results : []).filter(() => showAll)
  const total = data?.count ?? 0

  const columns: ReusableTableColumn<ProfilConsommation>[] = [
    {
      key: 'nom',
      header: 'Profil',
      sortable: true,
      render: (profil) => <span className="font-medium">{profil.nom}</span>,
    },
    {
      key: 'plafond_volume',
      header: 'Plafond',
      className: 'hidden text-xs md:table-cell',
      render: (profil) => formatPlafond(profil.plafond_volume),
    },
    {
      key: 'horaire',
      header: 'Créneaux',
      className: 'hidden text-xs lg:table-cell',
      render: (profil) =>
        formatHoraire(profil.heure_debut_autorisee, profil.heure_fin_autorisee),
    },
    {
      key: 'jours_autorises',
      header: 'Jours',
      className: 'hidden lg:table-cell',
      render: (profil) => (
        <div className="flex flex-wrap items-center gap-1.5">
          {formatJours(profil.jours_autorises).map((jour, index) => (
            <Badge
              key={`${jour}-${index}`}
              variant="outline"
              className="rounded-sm border-[#E9DDF2] bg-[#F3E8FF] font-medium text-[#6B21A8]"
            >
              {jour}
            </Badge>
          ))}
        </div>
      ),
    },
    {
      key: 'est_actif',
      header: 'Actif',
      render: (profil) =>
        profil.est_actif ? (
          <Badge className="rounded-sm border-transparent bg-primary/10 text-primary">
            Oui
          </Badge>
        ) : (
          <Badge variant="secondary" className="rounded-sm">
            Non
          </Badge>
        ),
    },
  ]

  return (
    <div className="space-y-4 p-3">
      <ReusableTable
        columns={columns}
        data={profils}
        rowKey="id"
        searchable
        searchValue={search}
        onSearchChange={(value) => {
          setSearch(value)
          resetPage()
        }}
        searchPlaceholder="Rechercher un profil…"
        selectable={false}
        sort={sort ?? null}
        onSortChange={(value) => {
          setSort(value ?? undefined)
          resetPage()
        }}
        pagination={{ total, page, pageSize, onPageChange: setPage, onPageSizeChange: setPageSize }}
        loading={isLoading}
        error={isError ? true : undefined}
        errorTitle="Impossible de charger les profils"
        errorMessage="Vos profils de consommation n’ont pas pu être chargés. Veuillez réessayer dans un instant."
        onRetry={() => void refetch()}
        emptyMessage="Aucun profil de consommation pour le moment. Les profils configurés apparaîtront ici."
        exportFilename="Profils de consommation"
        exportRows={profils}
        exportColumns={[
          { label: 'Profil', value: (profil) => profil.nom },
          { label: 'Plafond', value: (profil) => formatPlafond(profil.plafond_volume) },
          {
            label: 'Créneaux',
            value: (profil) =>
              formatHoraire(profil.heure_debut_autorisee, profil.heure_fin_autorisee),
          },
          { label: 'Jours', value: (profil) => formatJours(profil.jours_autorises).join(', ') },
          { label: 'Actif', value: (profil) => (profil.est_actif ? 'Oui' : 'Non') },
        ]}
        rowActions={[
          {
            label: 'Voir les détails',
            icon: Eye,
            onClick: (profil) => setDetailId(profil.id),
          },
        ]}
      />

      <DetailModal
        open={detailId !== null}
        onClose={() => setDetailId(null)}
        title="Détail du profil"
      >
        {detailId !== null ? (
          <ProfilConsommationDetailPage id={detailId} embedded />
        ) : null}
      </DetailModal>
    </div>
  )
}
