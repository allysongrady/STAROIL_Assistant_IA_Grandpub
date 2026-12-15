import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import {
  Banknote,
  CalendarDays,
  CreditCard,
  Eye,
  FileText,
  Image as ImageIcon,
  RotateCcw,
  SlidersHorizontal,
  Wallet,
} from 'lucide-react'
import { PageHeader, DetailModal } from '@/components/common'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { KpiCard } from '@/components/ui/kpi-card'
import {
  AdvancedFilterModal,
  ReusableTable,
  countActiveAdvancedFilters,
  type AdvancedFilterSection,
  type AdvancedFilterValue,
  type AdvancedFilterValues,
  type ReusableTableColumn,
} from '@/components/shared'
import { useListParams, useSpaceRoutes } from '@/hooks'
import { cn } from '@/lib/utils'
import { listMesCommandes } from '@/pages/client/commandes/services'
import { referentielDisplay } from '../constants'
import { useDevisesPaiement, useModesPaiement, usePaiements, useStatutsPaiement } from '../hooks'
import type { Paiement, PaiementFilters, ReferentielItem } from '../types'
import { PaiementDetailPage } from './PaiementDetailPage'
import {
  formatPaiementDate,
  formatPaiementMontant,
  paiementDeviseLabel,
  paiementModeLabel,
  paiementStatutLabel,
  shortRef,
} from '../utils'

export interface PaiementsListPageProps {
  basePath?: string
}

interface PaiementAdvancedFilters extends AdvancedFilterValues {
  statut_paiement: string
  mode_paiement: string
  devise: string
  reference: string
  reference_externe: string
  fournisseur_paiement: string
  montant_min: string
  montant_max: string
  date_initiation_after: string
  date_initiation_before: string
  date_confirmation_after: string
  date_confirmation_before: string
}

const EMPTY_ADVANCED_FILTERS: PaiementAdvancedFilters = {
  statut_paiement: '',
  mode_paiement: '',
  devise: '',
  reference: '',
  reference_externe: '',
  fournisseur_paiement: '',
  montant_min: '',
  montant_max: '',
  date_initiation_after: '',
  date_initiation_before: '',
  date_confirmation_after: '',
  date_confirmation_before: '',
}

export function PaiementsListPage({ basePath: providedBasePath }: PaiementsListPageProps = {}) {
  const { t } = useTranslation()
  const routes = useSpaceRoutes()
  const basePath = providedBasePath ?? routes.paiement ?? routes.root
  const [detailId, setDetailId] = useState<string | null>(null)
  const { page, pageSize, setPage, setPageSize, resetPage } = useListParams({}, 10)
  const [search, setSearch] = useState('')
  const [advancedFilters, setAdvancedFilters] = useState<PaiementAdvancedFilters>(EMPTY_ADVANCED_FILTERS)
  const [draftAdvancedFilters, setDraftAdvancedFilters] = useState<PaiementAdvancedFilters>(EMPTY_ADVANCED_FILTERS)
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [sort, setSort] = useState<string | undefined>(undefined)
  const [proofModal, setProofModal] = useState<{ url: string; title: string } | null>(null)
  const [proofError, setProofError] = useState(false)

  const openProof = (paiement: Paiement) => {
    if (!paiement.preuve_paiement) return
    setProofError(false)
    setProofModal({
      url: paiement.preuve_paiement,
      title: paiement.reference || shortRef(paiement.id),
    })
  }

  const filters = useMemo<PaiementFilters>(
    () => ({
      page,
      page_size: pageSize,
      search: search.trim() || undefined,
      statut_paiement: advancedFilters.statut_paiement || undefined,
      mode_paiement: advancedFilters.mode_paiement || undefined,
      devise: advancedFilters.devise || undefined,
      reference: advancedFilters.reference.trim() || undefined,
      reference_externe: advancedFilters.reference_externe.trim() || undefined,
      fournisseur_paiement: advancedFilters.fournisseur_paiement.trim() || undefined,
      montant_min: advancedFilters.montant_min === '' ? undefined : Number(advancedFilters.montant_min),
      montant_max: advancedFilters.montant_max === '' ? undefined : Number(advancedFilters.montant_max),
      date_initiation_after: advancedFilters.date_initiation_after || undefined,
      date_initiation_before: advancedFilters.date_initiation_before || undefined,
      date_confirmation_after: advancedFilters.date_confirmation_after || undefined,
      date_confirmation_before: advancedFilters.date_confirmation_before || undefined,
      ordering: sort,
    }),
    [advancedFilters, page, pageSize, search, sort],
  )

  const { data, isLoading, isError, refetch } = usePaiements(filters)
  const statutsQuery = useStatutsPaiement()
  const modesQuery = useModesPaiement()
  const devisesQuery = useDevisesPaiement()
  const commandesQuery = useQuery({
    queryKey: ['paiements', 'mes-commandes-ids'],
    queryFn: async () => {
      const ids = new Set<string>()
      let page = 1
      for (;;) {
        const res = await listMesCommandes({ page, page_size: 200 })
        for (const c of res.results ?? []) {
          if (c?.id) ids.add(String(c.id))
        }
        if (!res.next || (res.results?.length ?? 0) === 0) break
        page += 1
        if (page > 20) break
      }
      return Array.from(ids)
    },
    staleTime: 5 * 60 * 1000,
  })

  const commandeIds = useMemo(
    () => new Set(commandesQuery.data ?? []),
    [commandesQuery.data],
  )

  const items = useMemo(() => {
    const all = data?.results ?? []
    if (commandesQuery.isLoading) return all
    if (commandeIds.size === 0) return all
    return all.filter((p) => !p.commande || commandeIds.has(String(p.commande)))
  }, [commandeIds, commandesQuery.isLoading, data?.results])
  const total = commandesQuery.data && commandeIds.size > 0 ? items.length : (data?.count ?? items.length)

  const statutOptions = useMemo(
    () =>
      (statutsQuery.data ?? []).map((item) => ({
        value: String(item.id),
        label: referentielDisplay(item) || String(item.id),
      })),
    [statutsQuery.data],
  )
  const modeOptions = useMemo(
    () =>
      (modesQuery.data ?? []).map((item) => ({
        value: String(item.id),
        label: referentielDisplay(item) || String(item.id),
      })),
    [modesQuery.data],
  )
  const deviseOptions = useMemo(
    () =>
      (devisesQuery.data ?? []).map((item) => ({
        value: String(item.id),
        label: item.symbole || item.code || referentielDisplay(item) || String(item.id),
      })),
    [devisesQuery.data],
  )

  const statutById = useMemo(() => {
    const map = new Map<string, ReferentielItem>()
    for (const item of statutsQuery.data ?? []) map.set(String(item.id), item)
    return map
  }, [statutsQuery.data])

  const modeById = useMemo(() => {
    const map = new Map<string, ReferentielItem>()
    for (const item of modesQuery.data ?? []) map.set(String(item.id), item)
    return map
  }, [modesQuery.data])

  const deviseById = useMemo(() => {
    const map = new Map<string, string>()
    for (const item of devisesQuery.data ?? []) {
      const label = item.symbole || item.code || referentielDisplay(item)
      if (label) map.set(String(item.id), label)
    }
    return map
  }, [devisesQuery.data])

  const resolveDevise = useMemo(() => {
    return (p: Paiement) => {
      const direct = paiementDeviseLabel(p)
      if (direct) return direct
      if (p.devise != null) return deviseById.get(String(p.devise)) ?? ''
      return ''
    }
  }, [deviseById])

  const advancedSections = useMemo<AdvancedFilterSection[]>(
    () => [
      {
        key: 'classification',
        title: t('paiements.filters.classification', 'Classification'),
        description: t(
          'paiements.filters.classificationHint',
          'Statut et mode de paiement des paiements.',
        ),
        icon: CreditCard,
        fields: [
          {
            key: 'statut_paiement',
            type: 'single-select',
            label: t('paiements.filters.statut', 'Statut'),
            optionColumns: 2,
            fullWidth: true,
            options: statutOptions,
          },
          {
            key: 'mode_paiement',
            type: 'single-select',
            label: t('paiements.filters.mode', 'Mode'),
            optionColumns: 2,
            fullWidth: true,
            options: modeOptions,
          },
        ],
      },
      {
        key: 'references',
        title: t('paiements.filters.references', 'Références'),
        description: t(
          'paiements.filters.referencesHint',
          'Rechercher un paiement par référence ou fournisseur.',
        ),
        icon: FileText,
        fields: [
          {
            key: 'reference',
            type: 'text',
            label: t('paiements.fields.reference', 'Référence'),
            placeholder: t('paiements.filters.referencePlaceholder', 'Référence du paiement'),
            fullWidth: true,
          },
          {
            key: 'reference_externe',
            type: 'text',
            label: t('paiements.filters.referenceExterne', 'Référence externe'),
            placeholder: t('paiements.filters.referenceExternePlaceholder', 'Référence externe'),
          },
          {
            key: 'fournisseur_paiement',
            type: 'text',
            label: t('paiements.fields.fournisseur', 'Fournisseur'),
            placeholder: t('paiements.filters.fournisseurPlaceholder', 'Nom du fournisseur'),
          },
        ],
      },
      {
        key: 'amount',
        title: t('paiements.filters.amount', 'Montant et devise'),
        description: t(
          'paiements.filters.amountHint',
          'Filtrez par devise et fourchette de montants.',
        ),
        icon: Banknote,
        fields: [
          {
            key: 'devise',
            type: 'select',
            label: t('paiements.filters.devise', 'Devise'),
            options: deviseOptions,
            placeholder: t('paiements.filters.allDevises', 'Toutes les devises'),
          },
          {
            key: 'montant_range',
            type: 'number-range',
            label: t('paiements.fields.montant', 'Montant'),
            fromKey: 'montant_min',
            toKey: 'montant_max',
            fromLabel: t('common.advancedFilters.min', 'Minimum'),
            toLabel: t('common.advancedFilters.max', 'Maximum'),
            placeholderFrom: '0',
            placeholderTo: '∞',
            fullWidth: true,
          },
        ],
      },
      {
        key: 'period',
        title: t('paiements.filters.period', 'Périodes'),
        description: t(
          'paiements.filters.periodHint',
          'Délimitez les dates d’initiation et de confirmation.',
        ),
        icon: CalendarDays,
        columns: 1,
        fields: [
          {
            key: 'initiation_period',
            type: 'date-range',
            label: t('paiements.fields.dateInitiation', 'Date d’initiation'),
            fromKey: 'date_initiation_after',
            toKey: 'date_initiation_before',
            fullWidth: true,
          },
          {
            key: 'confirmation_period',
            type: 'date-range',
            label: t('paiements.fields.dateConfirmation', 'Date de confirmation'),
            fromKey: 'date_confirmation_after',
            toKey: 'date_confirmation_before',
            fullWidth: true,
          },
        ],
      },
    ],
    [deviseOptions, modeOptions, statutOptions, t],
  )

  const advancedFiltersCount = useMemo(
    () => countActiveAdvancedFilters(advancedFilters, advancedSections),
    [advancedFilters, advancedSections],
  )
  const hasAnyFilters = advancedFiltersCount > 0 || search !== ''

  const openAdvancedFilters = () => {
    setDraftAdvancedFilters(advancedFilters)
    setAdvancedOpen(true)
  }

  const updateDraftAdvancedFilter = (key: string, value: AdvancedFilterValue) => {
    setDraftAdvancedFilters((previous) => ({ ...previous, [key]: value }) as PaiementAdvancedFilters)
  }

  const resetDraftAdvancedFilters = () => setDraftAdvancedFilters(EMPTY_ADVANCED_FILTERS)

  const applyAdvancedFilters = () => {
    setAdvancedFilters(draftAdvancedFilters)
    resetPage()
    setAdvancedOpen(false)
  }

  const resetAllFilters = () => {
    setAdvancedFilters(EMPTY_ADVANCED_FILTERS)
    setSearch('')
    resetPage()
  }

  const kpi = useMemo(() => {
    const count = total
    const totalMontant = items.reduce((sum, p) => sum + (Number(p.montant) || 0), 0)
    const confirmed = items.filter((p) => Boolean(p.date_confirmation)).length
    return { count, totalMontant, confirmed }
  }, [items, total])

  const columns = useMemo<ReusableTableColumn<Paiement>[]>(() => [
    {
      key: 'reference',
      header: t('paiements.fields.reference', 'Référence'),
      sortable: true,
      render: (p) => (
        <Badge variant="secondary" className="font-mono text-xs">
          {p.reference || shortRef(p.id)}
        </Badge>
      ),
    },
    {
      key: 'commande',
      header: t('paiements.fields.commande', 'Commande'),
      render: (p) => <span className="font-mono text-xs">{shortRef(p.commande)}</span>,
    },
    {
      key: 'mode',
      header: t('paiements.fields.mode', 'Mode'),
      render: (p) => paiementModeLabel(p, modeById),
    },
    {
      key: 'montant',
      header: t('paiements.fields.montant', 'Montant'),
      className: 'text-right font-medium tabular-nums whitespace-nowrap',
      sortable: true,
      render: (p) => formatPaiementMontant(p.montant, resolveDevise(p)),
    },
    {
      key: 'statut',
      header: t('paiements.fields.statut', 'Statut'),
      render: (p) => <Badge variant="secondary">{paiementStatutLabel(p, statutById)}</Badge>,
    },
    {
      key: 'fournisseur',
      header: t('paiements.fields.fournisseur', 'Fournisseur'),
      render: (p) => p.fournisseur_paiement || '—',
    },
    {
      key: 'date_initiation',
      header: t('paiements.fields.dateInitiation', 'Date initiation'),
      className: 'whitespace-nowrap',
      sortable: true,
      render: (p) => formatPaiementDate(p.date_initiation ?? p.created_at),
    },
  ], [modeById, resolveDevise, statutById, t])

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('paiements.title', 'Paiements')}
        subtitle={t('paiements.subtitle', 'Liste de tous les paiements enregistrés.')}
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <KpiCard
          label={t('paiements.kpi.count', 'Paiements')}
          value={kpi.count}
          hint={t('paiements.kpi.countHint', 'Total sur le filtre courant')}
          tone="brand"
          icon={<Wallet className="size-5" aria-hidden="true" />}
        />
        <KpiCard
          label={t('paiements.kpi.amount', 'Montant (page)')}
          value={formatPaiementMontant(kpi.totalMontant, items[0] ? resolveDevise(items[0]) : '')}
          hint={t('paiements.kpi.amountHint', 'Somme des montants affichés')}
          tone="secondary"
          icon={<CreditCard className="size-5" aria-hidden="true" />}
        />
        <KpiCard
          label={t('paiements.kpi.confirmed', 'Confirmés (page)')}
          value={kpi.confirmed}
          hint={t('paiements.kpi.confirmedHint', 'Paiements avec date de confirmation')}
          tone="tertiary"
          icon={<CreditCard className="size-5" aria-hidden="true" />}
        />
      </div>

      <ReusableTable
        columns={columns}
        data={items}
        rowKey="id"
        loading={isLoading}
        error={isError}
        onRetry={() => void refetch()}
        emptyMessage="Aucun paiement pour le moment. Vos paiements et leur statut apparaîtront ici."
        searchable
        searchValue={search}
        onSearchChange={(value) => {
          setSearch(value)
          resetPage()
        }}
        searchPlaceholder={t('common.search')}
        toolbarActions={
          <>
            <button
              type="button"
              onClick={openAdvancedFilters}
              aria-haspopup="dialog"
              aria-expanded={advancedOpen}
              className={cn(
                'inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-sm font-medium transition-colors hover:bg-accent focus:outline-none focus-visible:outline-none',
                advancedFiltersCount > 0
                  ? 'border-primary/30 bg-primary/5 text-primary'
                  : 'border-gray-200 text-gray-700 dark:border-border dark:text-foreground',
              )}
            >
              <SlidersHorizontal className="size-4" aria-hidden="true" />
              {t('common.advancedFilters.title', 'Filtres')}
              {advancedFiltersCount > 0 && (
                <span className="rounded bg-primary px-1.5 text-xs font-semibold text-primary-foreground">
                  {advancedFiltersCount}
                </span>
              )}
            </button>
            {hasAnyFilters ? (
              <button
                type="button"
                onClick={resetAllFilters}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-sm text-gray-500 hover:bg-gray-50 focus:outline-none focus-visible:outline-none dark:text-muted-foreground dark:hover:bg-accent"
              >
                <RotateCcw className="size-4" aria-hidden="true" />
                {t('common.advancedFilters.reset', 'Réinitialiser')}
              </button>
            ) : null}
          </>
        }
        selectable={false}
        sort={sort ?? null}
        onSortChange={(next) => {
          setSort(next ?? undefined)
          setPage(1)
        }}
        pagination={{ page, pageSize, total, onPageChange: setPage, onPageSizeChange: setPageSize }}
        labels={{ results: (count) => `${count} ${t('common.results', 'résultat(s)')}` }}
        exportFilename={t('paiements.title', 'Paiements')}
        exportColumns={[
          { label: t('paiements.fields.reference', 'Référence'), value: (p) => p.reference || shortRef(p.id) },
          { label: t('paiements.fields.montant', 'Montant'), value: (p) => formatPaiementMontant(p.montant, resolveDevise(p)) },
          { label: t('paiements.fields.mode', 'Mode'), value: (p) => paiementModeLabel(p, modeById) },
          { label: t('paiements.fields.statut', 'Statut'), value: (p) => paiementStatutLabel(p, statutById) },
          { label: t('paiements.fields.datePaiement', 'Date'), value: (p) => p.date_initiation ? formatPaiementDate(p.date_initiation) : '—' },
          { label: t('paiements.fields.dateConfirmation', 'Confirmation'), value: (p) => p.date_confirmation ? formatPaiementDate(p.date_confirmation) : '—' },
        ]}
        rowActions={(p) => [
          {
            label: t('common.view'),
            icon: Eye,
            onClick: () => setDetailId(p.id),
          },
          ...(p.preuve_paiement
            ? [
                {
                  label: t('paiements.actions.viewProof', 'Voir la preuve'),
                  icon: ImageIcon,
                  onClick: () => openProof(p),
                },
              ]
            : []),
        ]}
      />

      <AdvancedFilterModal
        open={advancedOpen}
        onClose={() => setAdvancedOpen(false)}
        onApply={applyAdvancedFilters}
        onReset={resetDraftAdvancedFilters}
        values={draftAdvancedFilters}
        onChange={updateDraftAdvancedFilter}
        sections={advancedSections}
        title={t('common.advancedFilters.title', 'Filtres avancés')}
        description={t(
          'common.advancedFilters.description',
          'Affinez les résultats selon vos critères.',
        )}
        resetLabel={t('common.advancedFilters.reset', 'Réinitialiser')}
        applyLabel={t('common.advancedFilters.apply', 'Appliquer les filtres')}
        summaryTitle={t('common.advancedFilters.selected', 'Filtres sélectionnés')}
        criteriaLabel={t('common.advancedFilters.criteria', 'critère(s)')}
        allLabel={t('common.advancedFilters.all', 'Tous')}
        fromLabel={t('common.advancedFilters.from', 'Du')}
        toLabel={t('common.advancedFilters.to', 'Au')}
        minLabel={t('common.advancedFilters.min', 'Minimum')}
        maxLabel={t('common.advancedFilters.max', 'Maximum')}
        formatValue={(key, value) => {
          if (key === 'montant_min' || key === 'montant_max') {
            const amount = Number(value)
            return Number.isFinite(amount) ? amount.toLocaleString('fr-FR') : String(value)
          }
          return String(value)
        }}
      />

      <Dialog
        open={Boolean(proofModal)}
        onOpenChange={(open) => {
          if (!open) {
            setProofModal(null)
            setProofError(false)
          }
        }}
      >
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              {t('paiements.proof.title', 'Preuve de paiement')}
              {proofModal?.title ? ` — ${proofModal.title}` : ''}
            </DialogTitle>
          </DialogHeader>

          <div className="flex min-h-[200px] items-center justify-center">
            {proofModal?.url ? (
              proofError ? (
                <div className="text-muted-foreground text-center text-sm">
                  <p>{t('paiements.proof.notFound', 'Image introuvable ou impossible à charger.')}</p>
                  <a
                    href={proofModal.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary mt-2 inline-block underline underline-offset-4"
                  >
                    {t('paiements.proof.openLink', 'Ouvrir le lien')}
                  </a>
                </div>
              ) : (
                <img
                  src={proofModal.url}
                  alt={t('paiements.proof.alt', 'Preuve de paiement')}
                  className="max-h-[70vh] w-auto max-w-full rounded-md border object-contain"
                  onError={() => setProofError(true)}
                />
              )
            ) : null}
          </div>
        </DialogContent>
      </Dialog>

      <DetailModal
        open={detailId !== null}
        onClose={() => setDetailId(null)}
        title={t('paiements.detailTitle', 'Détail du paiement')}
      >
        {detailId !== null ? (
          <PaiementDetailPage id={detailId} embedded basePath={basePath} />
        ) : null}
      </DetailModal>
    </div>
  )
}
