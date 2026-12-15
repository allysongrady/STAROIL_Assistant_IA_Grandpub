import { useEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { Calendar, CreditCard, Eye, Image as ImageIcon, LoaderCircle, Plus, Percent, ShoppingCart, CardSim, Upload, X } from 'lucide-react'
import {
  PageHeader,
  FormModal,
  DetailModal,
  FORM_BUTTON_PRIMARY_CLASS,
  FORM_BUTTON_SECONDARY_CLASS,
} from '@/components/common'

const PAYMENT_PROOF_ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp']
const PAYMENT_PROOF_ACCEPTED_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp']
const PAYMENT_PROOF_MAX_SIZE = 5 * 1024 * 1024

import { PhoneField } from '@/components/forms'
import { useToast } from '@/components/ui/toast'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { KpiCard } from '@/components/ui/kpi-card'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { useListParams, useSpaceRoutes } from '@/hooks'
import { ReusableTable } from '@/components/shared'
import type { ReusableTableColumn } from '@/components/shared'
import { ApiError, apiClient } from '@/lib'
import { useAuthStore } from '@/store'
import { formatDateTime, formatVolume } from '@/utils'
import { STATUT_COMMANDE_OPTIONS, deviseLabel, referentielLabel, statutRefLabel } from '../constants'
import {
  buildModePayloadEntries,
  createEmptyPaymentFieldValues,
  getPaymentModeConfig,
  normalizePaymentModeCode,
  parseAmountInput,
  todayIsoDate,
  validatePaymentModeFields,
  type PaymentFieldErrors,
  type PaymentFieldValues,
} from '../constants/paymentModeConfig'
import { useDevises, useMesCommandes, useModesPaiement, useStatutsCommande, useTypesCarburant, useTypesCommande, usePrixCarburant } from '../hooks'
import type { Commande } from '../types'
import { commandeReferenceLabel, formatCommandeMontant } from '../utils'
import { CommandeFormDialog } from '../components'
import { CommandeDetailPage } from './CommandeDetailPage'

function formatKpiCurrencyAmount(amount: number): string {
  return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(amount)
}

/** Référence courte affichée : référence de paiement, sinon début de l'identifiant. */
function referenceCourte(commande: Commande): string {
  const paiement = commandeReferenceLabel(commande.reference_paiement)
  if (paiement) return paiement
  return commandeReferenceLabel(commande.reference) ?? '?'
}

/** Horodatage de tri : date de création, repli sur la date de commande. */
function commandeTimestamp(commande: Commande): number {
  const iso = commande.created_at || commande.date_commande || ''
  const time = Date.parse(iso)
  return Number.isFinite(time) ? time : 0
}

export interface CommandesListPageProps {
  /**
   * Base path of the list. Detail links are built from it, so the same screen
   * serves both client spaces (`/client/entreprise/commandes` by default,
   * `/client/particulier/commandes` for the individual space).
   */
  basePath?: string
  /**
   * Restricts the query to the connected client (`?client=ID`). Enabled by the
   * individual space; the enterprise space keeps its historical perimeter.
   */
  scopeToClient?: boolean
}

export function CommandesListPage({
  basePath: providedBasePath,
  scopeToClient = false,
}: CommandesListPageProps = {}) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const routes = useSpaceRoutes()
  const basePath = providedBasePath ?? routes.commandes ?? routes.root
  const [detailId, setDetailId] = useState<string | null>(null)
  const { resetPage } = useListParams({}, 9)
  const clientId = useAuthStore((state) => state.user?.clientId)
  const [search, setSearch] = useState('')
  const [statutFilter, setStatutFilter] = useState<number | 'all'>('all')
  const [typeFilter, setTypeFilter] = useState<number | 'all'>('all')
  const [createOpen, setCreateOpen] = useState(false)
  const [payModalOpen, setPayModalOpen] = useState(false)
  const [payModalCommande, setPayModalCommande] = useState<Commande | null>(null)
  const [payModalMode, setPayModalMode] = useState('')
  const [payModalMontant, setPayModalMontant] = useState('')
  const [payModalJustificatif, setPayModalJustificatif] = useState<File | null>(null)
  const [paySubmitting, setPaySubmitting] = useState(false)
  const [payError, setPayError] = useState('')
  const [payFieldErrors, setPayFieldErrors] = useState({ mode: '', montant: '', preuve: '' })
  const [paymentFields, setPaymentFields] = useState<PaymentFieldValues>(createEmptyPaymentFieldValues)
  const [paymentFieldErrors, setPaymentFieldErrors] = useState<PaymentFieldErrors>({})
  const [phoneFieldKey, setPhoneFieldKey] = useState(0)
  const [payProofPreviewUrl, setPayProofPreviewUrl] = useState<string | null>(null)
  const payProofInputRef = useRef<HTMLInputElement>(null)

  const { data, isLoading, isError, refetch } = useMesCommandes(
    scopeToClient && clientId
      ? { client: clientId, page_size: 200 }
      : { page_size: 200 },
  )
  const typesQuery = useTypesCommande()
  const statutsQuery = useStatutsCommande()
  const devisesQuery = useDevises()
  const typesCarburantQuery = useTypesCarburant()
  const prixCarburantQuery = usePrixCarburant()
  const modesPaiementQuery = useModesPaiement()
  const payModeSelectRef = useRef<HTMLSelectElement>(null)

  useEffect(() => {
    return () => {
      if (payProofPreviewUrl) URL.revokeObjectURL(payProofPreviewUrl)
    }
  }, [payProofPreviewUrl])

  useEffect(() => {
    if (payModalOpen && !modesPaiementQuery.isLoading && !modesPaiementQuery.isError) {
      payModeSelectRef.current?.focus()
    }
  }, [payModalOpen, modesPaiementQuery.isLoading, modesPaiementQuery.isError])

  const selectedPaymentMode = useMemo(
    () => (modesPaiementQuery.data ?? []).find((mode) => String(mode.id) === payModalMode) ?? null,
    [modesPaiementQuery.data, payModalMode],
  )
  const selectedPaymentModeCode = normalizePaymentModeCode(selectedPaymentMode?.code)
  const selectedPaymentModeConfig = getPaymentModeConfig(selectedPaymentModeCode)

  const resetPaymentModalState = (commande: Commande | null = null) => {
    setPayModalCommande(commande)
    setPayModalMode('')
    setPayModalMontant(commande ? String(commande.montant ?? '') : '')
    setPayModalJustificatif(null)
    setPayProofPreviewUrl((previous) => {
      if (previous) URL.revokeObjectURL(previous)
      return null
    })
    setPayError('')
    setPayFieldErrors({ mode: '', montant: '', preuve: '' })
    setPaymentFields(createEmptyPaymentFieldValues())
    setPaymentFieldErrors({})
    setPhoneFieldKey((key) => key + 1)
    if (payProofInputRef.current) payProofInputRef.current.value = ''
  }

  const handlePaymentModeChange = (nextModeId: string) => {
    setPayModalMode(nextModeId)
    setPayFieldErrors((previous) => ({ ...previous, mode: '', preuve: '' }))
    setPayError('')
    setPaymentFields(createEmptyPaymentFieldValues())
    setPaymentFieldErrors({})
    setPhoneFieldKey((key) => key + 1)
  }

  const updatePaymentField = (field: keyof PaymentFieldValues, value: string) => {
    setPaymentFields((previous) => ({ ...previous, [field]: value }))
    setPaymentFieldErrors((previous) => (previous[field] ? { ...previous, [field]: '' } : previous))
  }

  const handlePayProofChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return

    const fileName = file.name.toLowerCase()
    const hasAcceptedType = PAYMENT_PROOF_ACCEPTED_TYPES.includes(file.type)
    const hasAcceptedExtension = PAYMENT_PROOF_ACCEPTED_EXTENSIONS.some((ext) => fileName.endsWith(ext))
    if (!hasAcceptedType && !hasAcceptedExtension) {
      setPayModalJustificatif(null)
      setPayProofPreviewUrl((previous) => {
        if (previous) URL.revokeObjectURL(previous)
        return null
      })
      setPayFieldErrors((previous) => ({
        ...previous,
        preuve: t('common.payModal.imageTypeError', 'Format non accepté. Choisissez une image PNG, JPG ou WEBP.'),
      }))
      return
    }
    if (file.size > PAYMENT_PROOF_MAX_SIZE) {
      setPayModalJustificatif(null)
      setPayProofPreviewUrl((previous) => {
        if (previous) URL.revokeObjectURL(previous)
        return null
      })
      setPayFieldErrors((previous) => ({
        ...previous,
        preuve: t('common.payModal.imageSizeError', 'L’image ne doit pas dépasser 5 Mo.'),
      }))
      return
    }

    const objectUrl = URL.createObjectURL(file)
    setPayProofPreviewUrl((previous) => {
      if (previous) URL.revokeObjectURL(previous)
      return objectUrl
    })
    setPayModalJustificatif(file)
    setPayFieldErrors((previous) => ({ ...previous, preuve: '' }))
  }

  const clearPayProof = () => {
    setPayModalJustificatif(null)
    setPayProofPreviewUrl((previous) => {
      if (previous) URL.revokeObjectURL(previous)
      return null
    })
    setPayFieldErrors((previous) => ({ ...previous, preuve: '' }))
    if (payProofInputRef.current) payProofInputRef.current.value = ''
  }

  const availableTypes = (typesQuery.data ?? []).filter((item) =>
    /CART(?:E|ES)|TICKET/i.test(`${item.code} ${item.description ?? ''}`)
  )
  const typeOptions = availableTypes.map((item) => ({
    value: item.id,
    label: item.code,
  }))
  const deviseOptions = (devisesQuery.data ?? []).map((item) => ({
    value: item.id,
    label: item.code || String(item.id),
  }))
  // Libellés affichés : CODE du statut (pas la description), repli manuel, repli identifiant.
  const fetchedStatuts = (statutsQuery.data ?? []).map((item) => ({
    value: item.id,
    label: statutRefLabel(item),
  }))
  const statutOptions = fetchedStatuts.length > 0 ? fetchedStatuts : STATUT_COMMANDE_OPTIONS
  const statutCodeLabel = (commande: Commande): string =>
    commande.statut_display || statutsQuery.data?.find(
      (item) => item.id === commande.statut_commande || item.code.trim().toUpperCase() === commande.statut,
    )?.code?.trim() || commande.statut_code || commande.statut
  const typeLabel = (type: number | null | undefined): string => {
    if (type === null || type === undefined) return '-'
    return typeOptions.find((option) => option.value === type)?.label ?? '-'
  }
  // Code devise : renvientiel d'abord, repli sur le libellé Back.
  const commandeDevise = (commande: Commande): string =>
    deviseLabel(commande.devise, deviseOptions) || commande.devise_display?.trim() || ''

  // Commandes du client connecté uniquement (défense en profondeur : le Back filtre déjà par `?client=` dans l'espace particulier).
  const commandes = useMemo(() => {
    const all = data?.results ?? []
    if (!clientId) return all
    if (!all.some((commande) => commande.client != null && commande.client !== '')) return all
    return all.filter((commande) => commande.client === clientId)
  }, [data, clientId])

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return commandes.filter((commande) => {
      if (statutFilter !== 'all' && commande.statut_commande !== statutFilter) return false
      if (typeFilter !== 'all' && commande.type_commande !== typeFilter) return false
      if (
        query &&
        !(
          referenceCourte(commande).toLowerCase().includes(query) ||
          commande.id.toLowerCase().includes(query)
        )
      ) {
        return false
      }
      return true
    })
  }, [commandes, search, statutFilter, typeFilter])

  const sorted = useMemo(() => {
    // Copie systématique : l'ordre est recalculé (donc stable après
    // ajout/modification/suppression) sans jamais muter la source.
    // Par défaut : plus récentes d'abord (created_at, repli date_commande), tie-break déterministe par identifiant pour un ordre stable.
    return [...filtered].sort((a, b) => {
      const delta = commandeTimestamp(b) - commandeTimestamp(a)
      return delta !== 0 ? delta : b.id.localeCompare(a.id)
    })
  }, [filtered])

  // Synthèse du périmètre client (indépendante des filtres de la liste).
  const kpi = useMemo(() => {
    const count = commandes.length
    const byCurrency = new Map<string, { total: number; count: number }>()
    commandes.forEach((commande) => {
      if (commande.montant == null) return
      const amount = Number(commande.montant)
      if (!Number.isFinite(amount)) return
      const currency = (
        deviseLabel(commande.devise, deviseOptions) ||
        commande.devise_display?.trim() ||
        'BIF'
      ).toUpperCase()
      const current = byCurrency.get(currency) ?? { total: 0, count: 0 }
      byCurrency.set(currency, { total: current.total + amount, count: current.count + 1 })
    })
    const currencyTotals = [...byCurrency.entries()]
      .map(([currency, values]) => ({
        currency,
        total: values.total,
        average: values.total / values.count,
      }))
      .sort((a, b) => a.currency.localeCompare(b.currency))
    const now = new Date()
    const ceMois = commandes.filter((commande) => {
      const time = commandeTimestamp(commande)
      if (!time) return false
      const date = new Date(time)
      return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth()
    }).length
    return { count, currencyTotals, ceMois }
  }, [commandes, deviseOptions])

  const goToNewOrder = () => setCreateOpen(true)
  const commandeColumns = useMemo<ReusableTableColumn<Commande>[]>(() => [
    {
      key: 'reference',
      header: t('commandesClient.fields.reference'),
      sortable: true,
      accessor: (commande) => referenceCourte(commande),
      render: (commande) => (
        <Badge variant="secondary" className="font-mono text-xs">
          {referenceCourte(commande)}
        </Badge>
      ),
    },
    {
      key: 'type',
      header: t('commandesClient.fields.type'),
      render: (commande) => typeLabel(commande.type_commande),
    },
    {
      key: 'typeCarburant',
      header: t('commandesClient.fields.typeCarburant'),
      render: (commande) => {
        const typeCarburant = typesCarburantQuery.data?.find(
          (item) => item.id === commande.type_carburant,
        )
        return typeCarburant?.code?.trim() || '-'
      },
    },
    {
      key: 'volume_estime',
      header: t('commandesClient.fields.volume'),
      render: (commande) => {
        // Essayer d'abord la valeur estimée venant du serveur
        if (commande.volume_estime != null && Number.isFinite(commande.volume_estime)) {
          return formatVolume(commande.volume_estime)
        }
        // Sinon calculer depuis le montant et le prix correspondant à la devise.
        const selectedFuel = prixCarburantQuery.data?.find(
          (item) =>
            item.type_carburant === commande.type_carburant &&
            (commande.devise == null || item.devise === commande.devise),
        )
        if (
          selectedFuel &&
          selectedFuel.prix_unitaire > 0 &&
          commande.montant != null &&
          commande.montant > 0
        ) {
          const volume = commande.montant / selectedFuel.prix_unitaire
          return formatVolume(volume)
        }
        return '—'
      },
    },
    {
      key: 'amount',
      header: t('commandesClient.fields.amount'),
      className: 'text-right font-medium tabular-nums whitespace-nowrap',
      render: (commande) => formatCommandeMontant(commande.montant, commandeDevise(commande)),
    },
    {
      key: 'status',
      header: t('common.status'),
      render: (commande) => <Badge variant="secondary">{statutCodeLabel(commande)}</Badge>,
    },
    {
      key: 'date',
      header: t('commandesClient.fields.date'),
      className: 'whitespace-nowrap',
      render: (commande) => formatDateTime(commande.date_commande ?? commande.created_at),
    },
  ], [t, statutOptions, prixCarburantQuery, typeOptions, typesCarburantQuery])

  const { toast } = useToast()

  const resolveStatutPaiementAttenteId = async (): Promise<number | null> => {
    const isPendingLike = (value: unknown) => {
      const text = String(value ?? '').trim().toLowerCase().replace(/[\s_-]+/g, '')
      return text.includes('attent') || text.includes('pending') || text.includes('enattent')
    }

    try {
      const { data } = await apiClient.get<unknown>('/core/statuts-paiement/', {
        params: { page_size: 200 },
      })
      const raw = data && typeof data === 'object' ? (data as Record<string, unknown>) : {}
      const items = Array.isArray(data)
        ? data
        : Array.isArray(raw.results)
          ? raw.results
          : Array.isArray(raw.data)
            ? raw.data
            : []

      let fallbackId: number | null = null
      for (const item of items) {
        if (!item || typeof item !== 'object') continue
        const rec = item as Record<string, unknown>
        const id = Number(rec.id)
        if (!Number.isFinite(id)) continue
        if (fallbackId == null) fallbackId = id
        const code = String(rec.code ?? '').trim().toUpperCase()
        if (code === 'ATTENTE' || code === 'EN_ATTENTE' || code === 'PENDING') return id
        if (
          isPendingLike(rec.code) ||
          isPendingLike(rec.libelle) ||
          isPendingLike(rec.description) ||
          isPendingLike(rec.nom)
        ) {
          return id
        }
      }
      return null
    } catch {
      return null
    }
  }

  const handlePaySubmit = async () => {
    if (!payModalCommande) return

    const montant = parseAmountInput(payModalMontant)
    const modeCode = selectedPaymentModeCode
    const modeConfig = selectedPaymentModeConfig

    const resolvedDeviseId =
      payModalCommande.devise ??
      devisesQuery.data?.find((d) => /^(bif|fbu)$/i.test(String(d.code ?? d.symbole ?? '')))?.id ??
      devisesQuery.data?.[0]?.id ??
      null

    const baseErrors = {
      mode: !payModalMode
        ? t('common.payModal.modeRequired', 'Sélectionnez un mode de paiement.')
        : !modeCode || !modeConfig
          ? t('common.payModal.modeUnsupported', 'Mode de paiement non pris en charge.')
          : '',
      montant:
        montant !== null && montant > 0
          ? ''
          : t('common.payModal.amountRequired', 'Saisissez un montant supérieur à zéro.'),
      preuve:
        modeConfig?.preuveRequired && !payModalJustificatif
          ? t('common.payModal.proofRequired', 'Ajoutez une preuve de paiement.')
          : '',
    }

    const modeErrors =
      modeCode && modeConfig
        ? validatePaymentModeFields(
            modeCode,
            paymentFields,
            (key, defaultValue) => String(t(key, { defaultValue })),
          )
        : {}

    setPayFieldErrors(baseErrors)
    setPaymentFieldErrors(modeErrors)

    const hasErrors =
      Object.values(baseErrors).some(Boolean) || Object.values(modeErrors).some(Boolean)
    if (hasErrors) {
      setPayError('')
      return
    }

    if (!payModalMode || !modeCode || !modeConfig || montant === null || montant <= 0) return
    if (modeConfig.preuveRequired && !payModalJustificatif) return

    setPayError('')
    setPaySubmitting(true)
    try {
      const statutPaiementId = await resolveStatutPaiementAttenteId()
      if (statutPaiementId == null) {
        setPayError(
          t(
            'common.payModal.errors.statutPaiementUnavailable',
            "Impossible de déterminer le statut de paiement « en attente ». Réessayez ou contactez le support.",
          ),
        )
        return
      }

      const formData = new FormData()
      formData.append('commande', payModalCommande.id)
      formData.append('mode_paiement', payModalMode)
      formData.append('montant', String(montant))
      // Devise requise par le schéma API (commande ou devise par défaut disponible).
      if (resolvedDeviseId != null) {
        formData.append('devise', String(resolvedDeviseId))
      }
      // Statut de paiement par défaut : « en attente » (id entier depuis /core/statuts-paiement/).
      formData.append('statut_paiement', String(statutPaiementId))

      for (const [key, value] of buildModePayloadEntries(modeCode, paymentFields)) {
        formData.append(key, value)
      }

      // Preuve : obligatoire pour ESPECES, facultative sinon ; envoyée si présente.
      if (payModalJustificatif) {
        formData.append('preuve_paiement', payModalJustificatif, payModalJustificatif.name)
      }

      await apiClient.post('/finance/paiements/', formData)
      await refetch()
      setPayModalOpen(false)
      resetPaymentModalState(null)

      const reference = payModalCommande
        ? (commandeReferenceLabel(payModalCommande.reference_paiement) ?? commandeReferenceLabel(payModalCommande.reference) ?? '')
        : ''
      const contexteParts = [
        reference,
        formatCommandeMontant(montant, payModalCommande?.devise_display ?? null),
      ].filter(Boolean)
      const contexte = contexteParts.length ? ` ${contexteParts.join(' • ')}` : ''
      toast.success(t('commandesClient.form.paySuccess', { contexte }))
    } catch (error) {
      console.error('Erreur paiement:', error)
      if (error instanceof ApiError) {
        const payload = error.payload
        const details: string[] = []
        if (payload && typeof payload === 'object' && !Array.isArray(payload)) {
          for (const [key, value] of Object.entries(payload as Record<string, unknown>)) {
            if (key === 'detail' || key === 'message' || key === 'error') continue
            const msg = Array.isArray(value)
              ? value.map((v) => String(v)).join(' ')
              : typeof value === 'string'
                ? value
                : value && typeof value === 'object'
                  ? JSON.stringify(value)
                  : ''
            if (msg) details.push(`${key}: ${msg}`)
          }
        }
        setPayError(details.length > 0 ? details.join('\n') : error.message)
      } else if (error instanceof Error && error.message) {
        setPayError(error.message)
      } else {
        setPayError(t('commandesClient.form.error', 'Le paiement a échoué.'))
      }
    } finally {
      setPaySubmitting(false)
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('commandesClient.title')}
        subtitle={t('commandesClient.subtitle')}
        actions={
          <Button onClick={goToNewOrder}>
            <Plus className="size-4" aria-hidden="true" />
            {t('commandesClient.new')}
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label={t('commandesClient.kpi.count')}
          value={kpi.count}
          hint={t('commandesClient.kpi.countHint')}
          tone="brand"
          icon={<ShoppingCart className="size-5" aria-hidden="true" />}
        />
        <KpiCard
          label={t('commandesClient.kpi.amount')}
          value={kpi.currencyTotals.length === 1
            ? formatCommandeMontant(kpi.currencyTotals[0].total, kpi.currencyTotals[0].currency)
            : kpi.currencyTotals.length > 1 ? '' : '—'}
          valueDisplay={kpi.currencyTotals.length > 1 ? (
            <div className="grid w-full gap-1.5">
              {kpi.currencyTotals.map(({ currency, total }) => (
                <div key={currency} className="flex min-w-0 items-center justify-between gap-2 rounded-md border border-border/60 bg-muted/35 px-2.5 py-1.5">
                  <span className="min-w-0 truncate text-sm font-semibold tracking-tight sm:text-base">
                    {formatKpiCurrencyAmount(total)}
                  </span>
                  <Badge variant="outline" className="shrink-0 px-1.5 py-0 font-mono text-[10px] leading-5">
                    {currency}
                  </Badge>
                </div>
              ))}
            </div>
          ) : undefined}
          hint={t('commandesClient.kpi.amountHint')}
          tone="secondary"
          icon={<CreditCard className="size-5" aria-hidden="true" />}
        />
        <KpiCard
          label={t('commandesClient.kpi.average')}
          value={kpi.currencyTotals.length === 1
            ? formatCommandeMontant(kpi.currencyTotals[0].average, kpi.currencyTotals[0].currency)
            : kpi.currencyTotals.length > 1 ? '' : '—'}
          valueDisplay={kpi.currencyTotals.length > 1 ? (
            <div className="grid w-full gap-1.5">
              {kpi.currencyTotals.map(({ currency, average }) => (
                <div key={currency} className="flex min-w-0 items-center justify-between gap-2 rounded-md border border-border/60 bg-muted/35 px-2.5 py-1.5">
                  <span className="min-w-0 truncate text-sm font-semibold tracking-tight sm:text-base">
                    {formatKpiCurrencyAmount(average)}
                  </span>
                  <Badge variant="outline" className="shrink-0 px-1.5 py-0 font-mono text-[10px] leading-5">
                    {currency}
                  </Badge>
                </div>
              ))}
            </div>
          ) : undefined}
          hint={t('commandesClient.kpi.averageHint')}
          tone="brand"
          icon={<Percent className="size-5" aria-hidden="true" />}
        />
        <KpiCard
          label={t('commandesClient.kpi.thisMonth')}
          value={kpi.ceMois}
          hint={t('commandesClient.kpi.thisMonthHint')}
          tone="tertiary"
          icon={<Calendar className="size-5" aria-hidden="true" />}
        />
      </div>

      <ReusableTable
        columns={commandeColumns}
        data={sorted}
        rowKey="id"
        loading={isLoading}
        error={isError ? true : undefined}
        errorTitle={t('common.loadError', 'Erreur de chargement')}
        onRetry={() => void refetch()}
        emptyMessage="Aucune commande pour le moment. Vos commandes et leur suivi apparaîtront ici."
        searchable
        searchValue={search}
        onSearchChange={(value) => {
          setSearch(value)
          resetPage()
        }}
        searchPlaceholder={t('common.search')}
        selectFilters={[
          {
            key: 'type',
            label: t('commandesClient.filters.typeLabel'),
            value: typeFilter === 'all' ? 'all' : String(typeFilter),
            options: typeOptions,
            allLabel: t('commandesClient.filters.allTypes'),
            onChange: (value) => {
              setTypeFilter(value === 'all' ? 'all' : Number(value))
              resetPage()
            },
          },
          {
            key: 'statut',
            label: t('commandesClient.filters.statutLabel'),
            value: statutFilter === 'all' ? 'all' : String(statutFilter),
            options: statutOptions,
            allLabel: t('commandesClient.filters.all'),
            onChange: (value) => {
              setStatutFilter(value === 'all' ? 'all' : Number(value))
              resetPage()
            },
          },
        ]}
        selectable={false}
        initialPageSize={9}
        pageSizeOptions={[9, 15, 25, 50]}
        labels={{
          action: t('common.actions', 'Actions'),
          results: (count) => `${count} ${t('commandesClient.filters.results')}`,
        }}
        exportLabel={t('common.export', 'Exporter')}
        exportFilename={t('commandesClient.title', 'Commandes')}
        exportColumns={[
          { label: t('commandesClient.fields.reference'), value: (commande) => referenceCourte(commande) },
          { label: t('commandesClient.fields.type'), value: (commande) => typeLabel(commande.type_commande) },
          { label: t('commandesClient.fields.typeCarburant'), value: (commande) => { const tc = typesCarburantQuery.data?.find((item) => item.id === commande.type_carburant); return tc?.code?.trim() || '-' } },
          { label: t('commandesClient.fields.volume'), value: (commande) => { if (commande.volume_estime != null && Number.isFinite(commande.volume_estime)) return formatVolume(commande.volume_estime); const selectedFuel = prixCarburantQuery.data?.find((item) => item.type_carburant === commande.type_carburant && (commande.devise == null || item.devise === commande.devise)); if (selectedFuel && selectedFuel.prix_unitaire > 0 && commande.montant != null && commande.montant > 0) return formatVolume(commande.montant / selectedFuel.prix_unitaire); return '—' } },
          { label: t('commandesClient.fields.amount'), value: (commande) => formatCommandeMontant(commande.montant, commandeDevise(commande)) },
          { label: t('common.status'), value: (commande) => statutCodeLabel(commande) },
          { label: t('commandesClient.fields.date'), value: (commande) => commande.date_commande || commande.created_at ? formatDateTime(commande.date_commande ?? commande.created_at) : '' },
        ]}
        rowActions={(commande) => [
          {
            label: t('common.view'),
            icon: Eye,
            onClick: () => setDetailId(commande.id),
          },
          // « Payer » : affiché sauf statut « réglée » et « livrée »
          // (la carte livrée n'a plus de paiement en attente).
          ...(commande.statut !== 'REGLEE' && commande.statut !== 'LIVREE'
            ? [
                {
                  label: t('commandesClient.actions.pay'),
                  icon: CreditCard,
                  onClick: () => {
                    resetPaymentModalState(commande)
                    setPayModalOpen(true)
                  },
                },
              ]
            : []),
          // « Voir la carte » : dès que le paiement est validé (réglée ou
          // livrée), comme dans le module supports. Réutilise la page de
          // supports déjà existante (pas d'appel réseau ici).
          ...(commande.statut === 'REGLEE' || commande.statut === 'LIVREE'
            ? [
                {
                  label: t('commandesClient.actions.voirCarte'),
                  icon: CardSim,
                  onClick: () => {
                    navigate(routes.supports ?? routes.root)
                  },
                },
              ]
            : []),
        ]}
      />

      <CommandeFormDialog open={createOpen} onClose={() => setCreateOpen(false)} />

      {/* Modal de paiement using FormModal pattern */}
      {payModalOpen && (
        <FormModal
          open={payModalOpen}
          className="commande-form max-h-[90vh] w-full max-w-[420px]"
          headerClassName="px-5 py-3"
          bodyClassName="min-h-0 flex-1 space-y-4 overflow-y-auto bg-card px-5 py-4 sm:px-5 sm:py-4"
          footerClassName="px-5 py-3"
          onClose={() => {
            setPayModalOpen(false)
            resetPaymentModalState(null)
          }}
          title={
            <div className="space-y-0.5">
              <div>{t('common.payModal.title')}</div>
              {payModalCommande && (
                <div className="text-muted-foreground text-xs font-normal">
                  {t('commandesClient.fields.reference')} : {referenceCourte(payModalCommande)}
                </div>
              )}
            </div>
          }
          footer={
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                disabled={paySubmitting}
                onClick={() => {
                  setPayModalOpen(false)
                  resetPaymentModalState(null)
                }}
                className={FORM_BUTTON_SECONDARY_CLASS}
              >
                {t('common.cancel')}
              </Button>
              <Button
                type="button"
                onClick={handlePaySubmit}
                disabled={paySubmitting || modesPaiementQuery.isLoading || modesPaiementQuery.isError}
                className={FORM_BUTTON_PRIMARY_CLASS}
              >
                {paySubmitting && <LoaderCircle className="mr-2 size-4 animate-spin" aria-hidden="true" />}
                {paySubmitting ? t('common.saving', 'Envoi…') : t('common.payModal.pay')}
              </Button>
            </div>
          }
        >
          <div className="space-y-4">
            {payError ? (
              <div
                role="alert"
                className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
              >
                {payError}
              </div>
            ) : null}
            {modesPaiementQuery.isError ? (
              <div
                role="alert"
                className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
              >
                {t('common.payModal.modesError', 'Impossible de charger les modes de paiement. Réessayez plus tard.')}
              </div>
            ) : null}

            <div className="commande-field">
              <label className="commande-label" htmlFor="commande-paiement-mode">
                {t('commandesClient.fields.mode', 'Mode de paiement')}
                <span className="text-destructive">*</span>
              </label>
              <Select
                ref={payModeSelectRef}
                className="w-full"
                selectClassName="h-10 rounded-[5px] border-input bg-background px-3 text-sm shadow-none focus-visible:border-ring focus-visible:ring-ring/50"
                id="commande-paiement-mode"
                value={payModalMode}
                onChange={(event) => handlePaymentModeChange(event.target.value)}
                disabled={modesPaiementQuery.isLoading || modesPaiementQuery.isError}
                required
                aria-invalid={Boolean(payFieldErrors.mode)}
                aria-describedby={payFieldErrors.mode ? 'pay-mode-error' : undefined}
              >
                <option value="">
                  {modesPaiementQuery.isLoading
                    ? t('common.loading', 'Chargement…')
                    : t('commandesClient.form.selectMode', 'Sélectionner un mode')}
                </option>
                {(modesPaiementQuery.data ?? []).map((mode) => (
                  <option key={mode.id} value={mode.id}>{referentielLabel(mode)}</option>
                ))}
              </Select>
              {payFieldErrors.mode ? (
                <small id="pay-mode-error" role="alert" className="commande-error">{payFieldErrors.mode}</small>
              ) : null}
            </div>

            <div className="commande-field">
              <label className="commande-label" htmlFor="commande-paiement-montant">
                {t('commandesClient.fields.amount')}
                <span className="text-destructive">*</span>
              </label>
              <div className="space-y-1.5">
                <div className="flex h-10 w-full items-stretch overflow-hidden rounded-[5px] border border-input bg-transparent shadow-xs focus-within:ring-2 focus-within:ring-ring">
                  <Input
                    type="text"
                    inputMode="decimal"
                    id="commande-paiement-montant"
                    className="!h-full !min-w-0 !flex-1 !rounded-none !border-0 !bg-transparent !px-3 !py-1 !shadow-none !outline-none focus-visible:!ring-0"
                    value={payModalMontant}
                    onChange={(event) => {
                      setPayModalMontant(event.target.value)
                      setPayFieldErrors((previous) => ({ ...previous, montant: '' }))
                      setPayError('')
                    }}
                    required
                    aria-invalid={Boolean(payFieldErrors.montant)}
                    aria-describedby={payFieldErrors.montant ? 'pay-amount-error' : undefined}
                  />
                  <span className="flex w-20 shrink-0 items-center justify-center border-l border-input bg-muted/40 px-2 text-sm text-muted-foreground">
                    {payModalCommande ? commandeDevise(payModalCommande) || 'BIF' : 'BIF'}
                  </span>
                </div>
                {payFieldErrors.montant && <small id="pay-amount-error" role="alert" className="commande-error">{payFieldErrors.montant}</small>}
              </div>
            </div>

            {selectedPaymentModeCode === 'CARTE' ? (
              <div className="commande-field">
                <label className="commande-label" htmlFor="pay-carte-4digits">
                  {t('common.payModal.fields.cardLast4', '4 derniers chiffres de la carte')}
                  <span className="text-destructive">*</span>
                </label>
                <Input
                  id="pay-carte-4digits"
                  inputMode="numeric"
                  autoComplete="cc-number"
                  maxLength={4}
                  value={paymentFields.carte_quatre_derniers_chiffres}
                  onChange={(event) => {
                    const digits = event.target.value.replace(/\D/g, '').slice(0, 4)
                    updatePaymentField('carte_quatre_derniers_chiffres', digits)
                  }}
                  aria-invalid={Boolean(paymentFieldErrors.carte_quatre_derniers_chiffres)}
                  aria-describedby={paymentFieldErrors.carte_quatre_derniers_chiffres ? 'pay-card-error' : undefined}
                  className="h-10 rounded-[5px]"
                />
                {paymentFieldErrors.carte_quatre_derniers_chiffres ? (
                  <small id="pay-card-error" role="alert" className="commande-error">{paymentFieldErrors.carte_quatre_derniers_chiffres}</small>
                ) : null}
              </div>
            ) : null}

            {selectedPaymentModeCode === 'TICKET' ? (
              <div className="commande-field">
                <label className="commande-label" htmlFor="pay-ticket-ref">
                  {t('common.payModal.fields.referenceExterne', 'Référence externe')}
                  <span className="text-destructive">*</span>
                </label>
                <Input
                  id="pay-ticket-ref"
                  value={paymentFields.reference_externe}
                  onChange={(event) => updatePaymentField('reference_externe', event.target.value)}
                  aria-invalid={Boolean(paymentFieldErrors.reference_externe)}
                  aria-describedby={paymentFieldErrors.reference_externe ? 'pay-ticket-ref-error' : undefined}
                  className="h-10 rounded-[5px]"
                />
                {paymentFieldErrors.reference_externe ? (
                  <small id="pay-ticket-ref-error" role="alert" className="commande-error">{paymentFieldErrors.reference_externe}</small>
                ) : null}
              </div>
            ) : null}

            {selectedPaymentModeCode === 'MOBILE_MONEY' ? (
              <>
                <div className="commande-field">
                  <PhoneField
                    key={`mm-phone-${phoneFieldKey}`}
                    id="pay-mm-phone"
                    name="telephone_payeur"
                    label={t('common.payModal.fields.telephonePayeur', 'Téléphone du payeur')}
                    required
                    defaultCountry="sn"
                    error={paymentFieldErrors.telephone_payeur}
                    onChange={(phone) => updatePaymentField('telephone_payeur', phone)}
                  />
                </div>
                <div className="commande-field">
                  <label className="commande-label" htmlFor="pay-mm-provider">
                    {t('common.payModal.fields.fournisseur', 'Fournisseur de paiement')}
                    <span className="text-destructive">*</span>
                  </label>
                  <Select
                    id="pay-mm-provider"
                    className="w-full"
                    selectClassName="h-10 rounded-[5px] border-input bg-background px-3 text-sm shadow-none focus-visible:border-ring focus-visible:ring-ring/50"
                    value={paymentFields.fournisseur_paiement}
                    onChange={(event) => updatePaymentField('fournisseur_paiement', event.target.value)}
                    aria-invalid={Boolean(paymentFieldErrors.fournisseur_paiement)}
                    aria-describedby={paymentFieldErrors.fournisseur_paiement ? 'pay-mm-provider-error' : undefined}
                  >
                    <option value="">{t('common.payModal.fields.selectProvider', 'Sélectionner un fournisseur')}</option>
                    {(selectedPaymentModeConfig?.fournisseurOptions ?? []).map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </Select>
                  {paymentFieldErrors.fournisseur_paiement ? (
                    <small id="pay-mm-provider-error" role="alert" className="commande-error">{paymentFieldErrors.fournisseur_paiement}</small>
                  ) : (selectedPaymentModeConfig?.fournisseurOptions.length ?? 0) === 0 ? (
                    <small className="text-muted-foreground text-xs">
                      {t('common.payModal.fields.providerHint', 'Options fournisseur non définies dans le swagger (à confirmer côté backend).')}
                    </small>
                  ) : null}
                </div>
                <div className="commande-field">
                  <label className="commande-label" htmlFor="pay-mm-ref">
                    {t('common.payModal.fields.referenceExterne', 'Référence externe')}
                    <span className="text-destructive">*</span>
                  </label>
                  <Input
                    id="pay-mm-ref"
                    value={paymentFields.reference_externe}
                    onChange={(event) => updatePaymentField('reference_externe', event.target.value)}
                    aria-invalid={Boolean(paymentFieldErrors.reference_externe)}
                    aria-describedby={paymentFieldErrors.reference_externe ? 'pay-mm-ref-error' : undefined}
                    className="h-10 rounded-[5px]"
                  />
                  {paymentFieldErrors.reference_externe ? (
                    <small id="pay-mm-ref-error" role="alert" className="commande-error">{paymentFieldErrors.reference_externe}</small>
                  ) : null}
                </div>
              </>
            ) : null}

            {selectedPaymentModeCode === 'CREDIT' ? (
              <div className="commande-field">
                <label className="commande-label" htmlFor="pay-credit-due">
                  {t('common.payModal.fields.dateEcheance', "Date d'échéance")}
                  <span className="text-destructive">*</span>
                </label>
                <Input
                  id="pay-credit-due"
                  type="date"
                  min={todayIsoDate()}
                  value={paymentFields.date_echeance}
                  onChange={(event) => updatePaymentField('date_echeance', event.target.value)}
                  aria-invalid={Boolean(paymentFieldErrors.date_echeance)}
                  aria-describedby={paymentFieldErrors.date_echeance ? 'pay-credit-due-error' : undefined}
                  className="h-10 rounded-[5px]"
                />
                {paymentFieldErrors.date_echeance ? (
                  <small id="pay-credit-due-error" role="alert" className="commande-error">{paymentFieldErrors.date_echeance}</small>
                ) : null}
              </div>
            ) : null}

            <div className="commande-field">
              <span className="commande-label">
                {t('common.payModal.justificatif')}
                {selectedPaymentModeConfig?.preuveRequired ? <span className="text-destructive">*</span> : null}
              </span>
              <div className="space-y-2">
                <input
                  ref={payProofInputRef}
                  id="commande-paiement-preuve-input"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="peer sr-only"
                  onChange={handlePayProofChange}
                />
                {!payModalJustificatif ? (
                  <label
                    htmlFor="commande-paiement-preuve-input"
                    className={`flex w-full cursor-pointer items-center gap-3 rounded-lg border border-dashed px-4 py-3 text-left transition-colors peer-focus-visible:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-[#6B21A8] ${
                      payFieldErrors.preuve
                        ? 'border-destructive bg-destructive/5'
                        : 'border-border bg-background hover:border-primary/60'
                    }`}
                    aria-invalid={Boolean(payFieldErrors.preuve)}
                    aria-describedby={payFieldErrors.preuve ? 'pay-proof-error' : undefined}
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                      <Upload className="size-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">
                        {t('common.payModal.justificatif_cta', 'Cliquez pour choisir une image')}
                      </span>
                      <span className="text-muted-foreground block text-xs">
                        {t('common.payModal.justificatif_formats', 'PNG, JPG ou WEBP · 5 Mo max')}
                      </span>
                    </span>
                  </label>
                ) : (
                  <div className="flex w-full min-w-0 items-center gap-3 rounded-md border border-[#E9DDF2] px-2.5 py-2">
                    {payProofPreviewUrl ? (
                      <img src={payProofPreviewUrl} alt="" className="size-10 shrink-0 rounded-md object-cover" />
                    ) : (
                      <ImageIcon className="size-5 shrink-0 text-[#6B21A8]" aria-hidden="true" />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm">{payModalJustificatif.name}</span>
                      <span className="text-muted-foreground block text-xs">
                        {(payModalJustificatif.size / (1024 * 1024)).toFixed(1)} Mo
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={clearPayProof}
                      className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border px-2.5 py-1 text-xs text-foreground hover:bg-accent"
                    >
                      <X className="size-3.5" aria-hidden="true" />
                      {t('common.remove', 'Retirer')}
                    </button>
                  </div>
                )}
                {payFieldErrors.preuve ? (
                  <p id="pay-proof-error" role="alert" className="text-xs text-destructive">
                    {payFieldErrors.preuve}
                  </p>
                ) : null}
              </div>
              {!selectedPaymentModeConfig?.preuveRequired ? (
                <p className="text-muted-foreground text-xs">
                  {t('common.payModal.justificatif_optional', 'Facultatif pour ce mode de paiement.')}
                </p>
              ) : null}
            </div>
          </div>
        </FormModal>
      )}

      <DetailModal
        open={detailId !== null}
        onClose={() => setDetailId(null)}
        title={t('commandesClient.detailTitle')}
      >
        {detailId !== null ? (
          <CommandeDetailPage
            id={detailId}
            embedded
            basePath={basePath}
            onClose={() => setDetailId(null)}
          />
        ) : null}
      </DetailModal>
    </div>
  )
}
