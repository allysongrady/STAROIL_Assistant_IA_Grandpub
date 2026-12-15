import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import { useTranslation } from 'react-i18next'
import {
  AlertCircle,
  Banknote,
  CheckCircle2,
  FileQuestion,
  FileText,
  Fuel,
  LoaderCircle,
  MapPin,
  MessageSquareWarning,
  Paperclip,
  Upload,
  Wrench,
  X,
  type LucideIcon,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/components/ui/toast'
import { useMyTransactionList } from '@/pages/client/historique/hooks'
import { usePaiements } from '@/pages/client/paiement/hooks'
import { useAuthStore } from '@/store'
import {
  ACCEPTED_FILE_EXTENSIONS,
  ACCEPTED_FILE_TYPES,
  RECLAMATION_SUBJECT,
  TICKET_CATEGORIE,
  TICKET_TYPE_INCIDENT,
  buildPayload,
  formatFileSize,
  getFileValidationError,
  getIncidentsErrorMessage,
  incidentIssuesToErrors,
  validateIncident,
  type CategorieReclamation,
  type CategorieTechnique,
  type IncidentFormValues,
  type TypeIncident,
} from '@/services/incidents'
import { useCreateIncident, useIncidentPompes, useReseauStations } from '@/services/queries'
import type { MyTransaction } from '@/services/transactions'
import type { Paiement } from '@/pages/client/paiement/types'
import { cn } from '@/lib/utils'
import { formatDateTime, formatMontantBIF } from '@/utils'

type FieldName = keyof IncidentFormValues

const EMPTY_BRANCH = {
  categorie: '',
  station: '',
  pompe: '',
  autre_categorie: '',
  categorie_reclamation: '',
  transaction_id: '',
  paiement_id: '',
  autre: '',
} as const

const BRANCH_FIELDS: readonly FieldName[] = [
  'categorie',
  'station',
  'pompe',
  'autre_categorie',
  'categorie_reclamation',
  'transaction_id',
  'paiement_id',
  'autre',
]

const FIELD_ORDER: readonly FieldName[] = [
  'type_incident',
  'categorie',
  'station',
  'pompe',
  'autre_categorie',
  'categorie_reclamation',
  'transaction_id',
  'paiement_id',
  'autre',
  'description',
  'piece_jointe',
]

function initialValues(): IncidentFormValues {
  return {
    type_incident: '',
    ...EMPTY_BRANCH,
    description: '',
    piece_jointe: null,
  }
}

function fieldId(name: FieldName): string {
  return `incident-${name}`
}

function errorId(name: FieldName): string {
  return `${fieldId(name)}-error`
}

function focusId(name: FieldName): string {
  if (name === 'type_incident') return `incident-type-${TICKET_TYPE_INCIDENT.INCIDENT}`
  if (name === 'categorie') return `incident-categorie-${TICKET_CATEGORIE.STATION}`
  if (name === 'categorie_reclamation') return `incident-reclamation-category-${RECLAMATION_SUBJECT.TRANSACTION}`
  return fieldId(name)
}

function FieldError({ name, message }: { name: FieldName; message?: string }) {
  if (!message) return null
  return (
    <p id={errorId(name)} className="text-destructive text-xs" role="alert">
      {message}
    </p>
  )
}

/** Reveal 150 ms : uniquement hauteur (via grille) et opacité. */
function Reveal({ show, children }: { show: boolean; children: React.ReactNode }) {
  return (
    <div
      aria-hidden={!show}
      inert={!show}
      className={cn(
        'grid transition-[grid-template-rows,opacity] duration-150 ease-out motion-reduce:transition-none',
        show
          ? 'grid-rows-[1fr] opacity-100'
          : 'pointer-events-none grid-rows-[0fr] opacity-0',
      )}
    >
      {/* p-1 / -m-1 : laisse la place à l'anneau de focus sans le rogner */}
      <div className="-m-1 min-h-0 overflow-hidden p-1">{children}</div>
    </div>
  )
}

/** Encadré qui regroupe les champs dépendant d'un choix (visuellement rattaché aux cartes). */
function FieldPanel({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-muted/30 space-y-4 rounded-lg border p-4 sm:p-5">{children}</div>
  )
}

interface ChoiceOption<T extends string> {
  value: T
  title: string
  hint: string
  icon: LucideIcon
}

/** Cartes/radios sélectionnables, navigables au clavier (flèches, Home/End). */
function ChoiceCards<T extends string>({
  idPrefix,
  legend,
  options,
  value,
  onChange,
  error,
  columns = 'sm:grid-cols-3',
}: {
  idPrefix: string
  legend: string
  options: readonly ChoiceOption<T>[]
  value: T | ''
  onChange: (value: T) => void
  error?: string
  columns?: string
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const selectedIndex = options.findIndex((option) => option.value === value)
  const activeIndex = selectedIndex >= 0 ? selectedIndex : 0

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextIndex = (index + 1) % options.length
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp')
      nextIndex = (index - 1 + options.length) % options.length
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = options.length - 1
    else return

    event.preventDefault()
    onChange(options[nextIndex].value)
    const buttons = containerRef.current?.querySelectorAll<HTMLButtonElement>('button[role="radio"]')
    buttons?.[nextIndex]?.focus()
  }

  return (
    <fieldset className="space-y-3">
      <legend id={`${idPrefix}-legend`} className="text-sm font-medium">
        {legend} <span className="text-destructive">*</span>
      </legend>
      <div
        ref={containerRef}
        role="radiogroup"
        aria-labelledby={`${idPrefix}-legend`}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${idPrefix}-error` : undefined}
        className={cn('grid gap-3', columns)}
      >
        {options.map((option, index) => {
          const selected = option.value === value
          const Icon = option.icon
          return (
            <button
              key={option.value}
              type="button"
              id={`${idPrefix}-${option.value}`}
              role="radio"
              aria-checked={selected}
              tabIndex={index === activeIndex ? 0 : -1}
              onClick={() => onChange(option.value)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className={cn(
                'flex items-start gap-3 rounded-lg border p-4 text-left shadow-xs outline-none transition-colors',
                'focus-visible:ring-ring focus-visible:ring-[3px] focus-visible:border-ring',
                selected
                  ? 'border-primary bg-primary/5 ring-primary/30 ring-1'
                  : 'border-border hover:border-primary/50 hover:bg-accent/40',
                error && !selected && 'border-destructive/60',
              )}
            >
              <span
                className={cn(
                  'mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-md',
                  selected ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground',
                )}
              >
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 space-y-1">
                <span className="block text-sm font-semibold">{option.title}</span>
                <span className="text-muted-foreground block text-xs leading-relaxed">{option.hint}</span>
              </span>
            </button>
          )
        })}
      </div>
      {error && (
        <p id={`${idPrefix}-error`} className="text-destructive text-xs" role="alert">
          {error}
        </p>
      )}
    </fieldset>
  )
}

function transactionLabel(transaction: MyTransaction): string {
  const date = formatDateTime(transaction.date_transaction ?? transaction.created_at)
  const amount = transaction.montant_total === null ? Number.NaN : Number(transaction.montant_total)
  const formattedAmount = Number.isFinite(amount) ? formatMontantBIF(amount) : '—'
  const station = transaction.station_display?.trim() || 'Station inconnue'
  return `${date} · ${formattedAmount} · ${station}`
}

function paiementLabel(paiement: Paiement): string {
  const reference = paiement.reference?.trim() || paiement.id
  const date = paiement.date_initiation ? formatDateTime(paiement.date_initiation) : ''
  const amount = paiement.montant === null ? Number.NaN : Number(paiement.montant)
  const formattedAmount = Number.isFinite(amount) ? formatMontantBIF(amount) : ''
  return [reference, date, formattedAmount].filter(Boolean).join(' · ')
}

interface IncidentFormProps {
  onClose: () => void
  /** Rafraîchit la liste après une création réussie. */
  onCreated?: () => void
}

/** Formulaire de déclaration, utilisé à l'intérieur de `IncidentFormDialog`. */
export function IncidentForm({ onClose, onCreated }: IncidentFormProps) {
  const { t } = useTranslation()
  const { toast } = useToast()
  const clientId = useAuthStore((state) => state.user?.clientId ?? null)

  const [values, setValues] = useState<IncidentFormValues>(initialValues)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [hasSubmitted, setHasSubmitted] = useState(false)
  const [pendingFocus, setPendingFocus] = useState<string | null>(null)
  const [apiError, setApiError] = useState<string | null>(null)
  const [success, setSuccess] = useState<{ reference: string } | null>(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const previewUrlRef = useRef('')
  const [dragging, setDragging] = useState(false)

  function releasePreviewUrl() {
    if (!previewUrlRef.current) return
    URL.revokeObjectURL(previewUrlRef.current)
    previewUrlRef.current = ''
  }

  const createIncident = useCreateIncident()
  const stationsQuery = useReseauStations()
  // Même endpoint que la liste des transactions : GET /clients/moi/transactions/.
  const transactionsQuery = useMyTransactionList()
  const paymentsQuery = usePaiements({ page_size: 200 })
  const pumpsQuery = useIncidentPompes(values.station)

  // L'URL d'aperçu est créée lors du choix du fichier ; l'effet ne sert qu'à
  // libérer la ressource à la fermeture du formulaire.
  useEffect(
    () => () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
    },
    [],
  )

  useEffect(() => {
    if (!pendingFocus) return
    const frame = requestAnimationFrame(() => {
      document.getElementById(pendingFocus)?.focus()
      setPendingFocus(null)
    })
    return () => cancelAnimationFrame(frame)
  }, [pendingFocus, values.type_incident, values.categorie])

  const stationOptions = useMemo(
    () =>
      (stationsQuery.data ?? []).map((station) => ({
        value: station.id,
        label:
          [station.name, station.city || station.code]
            .filter(Boolean)
            .join(' — ') || `Station ${station.id}`,
      })),
    [stationsQuery.data],
  )

  const pumpOptions = useMemo(
    () => (pumpsQuery.data ?? []).map((pump) => ({ value: pump.id, label: pump.label })),
    [pumpsQuery.data],
  )

  const payments = paymentsQuery.data?.results ?? []
  const selectedPayment =
    payments.find((paiement) => paiement.id === values.paiement_id) ?? null
  const selectedTransaction =
    (transactionsQuery.data ?? []).find(
      (transaction) => transaction.id === values.transaction_id,
    ) ?? null

  // Les précisions sans champ dédié sont préfixées à la description. Le
  // paiement sélectionné est résolu ici en transaction : le backend n'a pas de
  // champ `paiement_id` sur la création de ticket.
  const payloadOptions = useMemo(
    () => ({
      clientId,
      paymentTransactionId: selectedPayment?.transaction ?? null,
      paymentReference: selectedPayment?.reference ?? null,
      transactionReference: selectedTransaction?.reference ?? null,
      labels: {
        autreCategorie: t('incidents.autreCategorieLabel'),
        autre: t('incidents.autreLabel'),
        reclamationTransaction: t('incidents.reclamationTransaction'),
        reclamationPayment: t('incidents.reclamationPayment'),
        paymentReference: t('incidents.paymentReferenceLabel'),
        transactionReference: t('incidents.transactionReferenceLabel'),
      },
    }),
    [
      clientId,
      selectedPayment?.transaction,
      selectedPayment?.reference,
      selectedTransaction?.reference,
      t,
    ],
  )

  const typeOptions: readonly ChoiceOption<TypeIncident>[] = [
    {
      value: TICKET_TYPE_INCIDENT.INCIDENT,
      title: t('incidents.typeTechniqueTitle'),
      hint: t('incidents.typeTechniqueHint'),
      icon: Wrench,
    },
    {
      value: TICKET_TYPE_INCIDENT.RECLAMATION,
      title: t('incidents.typeReclamationTitle'),
      hint: t('incidents.typeReclamationHint'),
      icon: MessageSquareWarning,
    },
    {
      value: TICKET_TYPE_INCIDENT.AUTRE,
      title: t('incidents.typeAutreTitle'),
      hint: t('incidents.typeAutreHint'),
      icon: FileQuestion,
    },
  ]

  const categorieOptions: readonly ChoiceOption<CategorieTechnique>[] = [
    {
      value: TICKET_CATEGORIE.STATION,
      title: t('incidents.categorieStation'),
      hint: t('incidents.categorieStationHint'),
      icon: MapPin,
    },
    {
      value: TICKET_CATEGORIE.POMPE,
      title: t('incidents.categoriePompe'),
      hint: t('incidents.categoriePompeHint'),
      icon: Fuel,
    },
    {
      value: TICKET_CATEGORIE.AUTRE,
      title: t('incidents.categorieAutre'),
      hint: t('incidents.categorieAutreHint'),
      icon: FileQuestion,
    },
  ]

  const reclamationCategorieOptions: readonly ChoiceOption<CategorieReclamation>[] = [
    {
      value: RECLAMATION_SUBJECT.TRANSACTION,
      title: t('incidents.reclamationTransaction'),
      hint: t('incidents.reclamationTransactionHint'),
      icon: FileText,
    },
    {
      value: RECLAMATION_SUBJECT.PAIEMENT,
      title: t('incidents.reclamationPayment'),
      hint: t('incidents.reclamationPaymentHint'),
      icon: Banknote,
    },
    {
      value: RECLAMATION_SUBJECT.AUTRE,
      title: t('incidents.reclamationOther'),
      hint: t('incidents.reclamationOtherHint'),
      icon: FileQuestion,
    },
  ]

  function clearFieldState(names: readonly FieldName[]) {
    setErrors((current) => {
      const next = { ...current }
      names.forEach((name) => delete next[name])
      return next
    })
    setTouched((current) => {
      const next = { ...current }
      names.forEach((name) => delete next[name])
      return next
    })
  }

  function collectErrors(source: IncidentFormValues): Record<string, string> {
    const result = validateIncident(source)
    const collected = result.success
      ? {}
      : incidentIssuesToErrors(result.error.issues)
    if (!source.type_incident) {
      collected.type_incident = t('incidents.errorType')
    }
    return collected
  }

  function validateField(name: FieldName, source: IncidentFormValues = values) {
    const message = collectErrors(source)[name] ?? ''
    setErrors((current) => ({ ...current, [name]: message }))
    setTouched((current) => ({ ...current, [name]: true }))
  }

  function updateField<K extends FieldName>(name: K, value: IncidentFormValues[K]) {
    const next = { ...values, [name]: value }
    setValues(next)
    if (touched[name] || hasSubmitted) {
      setErrors((current) => ({ ...current, [name]: collectErrors(next)[name] ?? '' }))
    }
  }

  function handleTypeChange(type: TypeIncident) {
    if (type === values.type_incident) return
    setValues((current) => ({ ...current, ...EMPTY_BRANCH, type_incident: type }))
    clearFieldState(BRANCH_FIELDS)
    setApiError(null)
    setSuccess(null)
    if (type === TICKET_TYPE_INCIDENT.AUTRE) setPendingFocus(fieldId('autre'))
  }

  function handleCategorieChange(categorie: CategorieTechnique) {
    if (categorie === values.categorie) return
    setValues((current) => ({ ...current, categorie, station: '', pompe: '', autre_categorie: '' }))
    clearFieldState(['station', 'pompe', 'autre_categorie'])
    if (categorie === TICKET_CATEGORIE.AUTRE) setPendingFocus(fieldId('autre_categorie'))
  }

  function handleStationChange(station: string) {
    setValues((current) => ({ ...current, station, pompe: '' }))
    clearFieldState(['pompe'])
  }

  function handleCategorieReclamationChange(
    categorie_reclamation: IncidentFormValues['categorie_reclamation'],
  ) {
    setValues((current) => ({ ...current, categorie_reclamation, transaction_id: '', paiement_id: '' }))
    clearFieldState(['categorie_reclamation', 'transaction_id', 'paiement_id'])
  }

  function applyFile(file: File | null) {
    releasePreviewUrl()
    if (file && file.type.startsWith('image/')) {
      const url = URL.createObjectURL(file)
      previewUrlRef.current = url
      setPreviewUrl(url)
    } else {
      setPreviewUrl('')
    }
    updateField('piece_jointe', file)
    setTouched((current) => ({ ...current, piece_jointe: true }))
    setErrors((current) => ({
      ...current,
      piece_jointe: getFileValidationError(file) ?? '',
    }))
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    applyFile(event.target.files?.[0] ?? null)
    // Permet de resélectionner le même fichier après l'avoir retiré.
    event.target.value = ''
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault()
    setDragging(false)
    const file = event.dataTransfer.files?.[0]
    if (file) applyFile(file)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setHasSubmitted(true)
    setApiError(null)
    setSuccess(null)

    const allErrors = collectErrors(values)
    setErrors(allErrors)
    setTouched(
      FIELD_ORDER.reduce<Record<string, boolean>>((acc, name) => {
        acc[name] = true
        return acc
      }, {}),
    )

    const firstInvalid = FIELD_ORDER.find((name) => allErrors[name])
    if (firstInvalid) {
      requestAnimationFrame(() => document.getElementById(focusId(firstInvalid))?.focus())
      return
    }

    try {
      const created = await createIncident.mutateAsync(buildPayload(values, payloadOptions))
      toast.success(t('incidents.submitSuccess'))
      onCreated?.()
      setSuccess({ reference: created.reference })
      releasePreviewUrl()
      setPreviewUrl('')
      setValues(initialValues())
      setErrors({})
      setTouched({})
      setHasSubmitted(false)
    } catch (caught) {
      const message = getIncidentsErrorMessage(caught)
      setApiError(message)
      toast.error(message)
    }
  }

  const showError = (name: FieldName) => (touched[name] || hasSubmitted ? errors[name] : undefined)
  const describedBy = (name: FieldName, extra?: string) =>
    [showError(name) ? errorId(name) : undefined, extra].filter(Boolean).join(' ') || undefined

  return (
    <div className="space-y-5">
      {success && (
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="flex flex-wrap items-start gap-3 p-4">
            <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-sm font-semibold">{t('incidents.successTitle')}</p>
              <p className="text-muted-foreground text-sm">
                {t('incidents.successMessage')}{' '}
                <Badge variant="secondary" className="rounded-sm">
                  {t('incidents.statusPending')}
                </Badge>
              </p>
              <p className="text-muted-foreground text-xs">
                {success.reference
                  ? t('incidents.referenceLabel', { reference: success.reference })
                  : t('incidents.referenceUnavailable')}
              </p>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              {t('incidents.close')}
            </Button>
          </CardContent>
        </Card>
      )}

      {!success && (
        <form onSubmit={(event) => void handleSubmit(event)} noValidate className="space-y-6">
          <Card>
            <CardContent className="p-5 sm:p-6">
              {/* ─── Bloc 1 : type de demande ─── */}
              <ChoiceCards
                idPrefix="incident-type"
                legend={t('incidents.typeLabel')}
                options={typeOptions}
                value={values.type_incident}
                onChange={handleTypeChange}
                error={showError('type_incident')}
              />

              <Reveal show={values.type_incident !== ''}>
                <div className="space-y-6 pt-6">
                  {/* ─── Bloc 2 : précisions selon le type ─── */}
                  <section className="space-y-4 border-t pt-6">
                    {values.type_incident === TICKET_TYPE_INCIDENT.INCIDENT && (
                      <>
                        <ChoiceCards
                          idPrefix="incident-categorie"
                          legend={t('incidents.categorieLabel')}
                          options={categorieOptions}
                          value={values.categorie}
                          onChange={handleCategorieChange}
                          error={showError('categorie')}
                        />

                        <Reveal show={values.categorie !== ''}>
                          <FieldPanel>
                            {(values.categorie === TICKET_CATEGORIE.STATION ||
                              values.categorie === TICKET_CATEGORIE.POMPE) && (
                              <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-2">
                                  <Label htmlFor={fieldId('station')}>
                                    {t('incidents.stationLabel')}{' '}
                                    <span className="text-destructive">*</span>
                                  </Label>
                                  <Select
                                    id={fieldId('station')}
                                    value={values.station}
                                    disabled={stationsQuery.isLoading}
                                    onChange={(event) => handleStationChange(event.target.value)}
                                    onBlur={() => validateField('station')}
                                    aria-invalid={Boolean(showError('station'))}
                                    aria-describedby={describedBy('station')}
                                    className="w-full"
                                  >
                                    <option value="">
                                      {stationsQuery.isLoading
                                        ? t('incidents.stationsLoading')
                                        : t('incidents.stationPlaceholder')}
                                    </option>
                                    {stationOptions.map((option) => (
                                      <option key={option.value} value={option.value}>
                                        {option.label}
                                      </option>
                                    ))}
                                    {!stationsQuery.isLoading && stationOptions.length === 0 && (
                                      <option value="" disabled>
                                        {t('incidents.noStations')}
                                      </option>
                                    )}
                                  </Select>
                                  {!stationsQuery.isLoading && stationOptions.length === 0 && (
                                    <p className="text-muted-foreground text-xs" role="status">
                                      {t('incidents.stationsUnavailable')}
                                    </p>
                                  )}
                                  <FieldError name="station" message={showError('station')} />
                                </div>

                                {values.categorie === TICKET_CATEGORIE.POMPE && (
                                  <div className="space-y-2">
                                    <Label htmlFor={fieldId('pompe')}>
                                      {t('incidents.pompeLabel')}{' '}
                                      <span className="text-destructive">*</span>
                                    </Label>
                                    <Select
                                      id={fieldId('pompe')}
                                      value={values.pompe}
                                      disabled={values.station === '' || pumpsQuery.isLoading}
                                      onChange={(event) => updateField('pompe', event.target.value)}
                                      onBlur={() => validateField('pompe')}
                                      aria-invalid={Boolean(showError('pompe'))}
                                      aria-describedby={describedBy('pompe', 'incident-pompe-hint')}
                                      className="w-full"
                                    >
                                      <option value="">
                                        {values.station === ''
                                          ? t('incidents.pumpDisabledHint')
                                          : pumpsQuery.isLoading
                                            ? t('incidents.pumpsLoading')
                                            : t('incidents.pompePlaceholder')}
                                      </option>
                                      {pumpOptions.map((option) => (
                                        <option key={option.value} value={option.value}>
                                          {option.label}
                                        </option>
                                      ))}
                                      {values.station !== '' &&
                                        !pumpsQuery.isLoading &&
                                        (pumpsQuery.isError || pumpOptions.length === 0) && (
                                          <option value="" disabled>
                                            {t('incidents.noPumps')}
                                          </option>
                                        )}
                                    </Select>
                                    <p
                                      id="incident-pompe-hint"
                                      className="text-muted-foreground text-xs"
                                    >
                                      {values.station === ''
                                        ? t('incidents.pumpDisabledHint')
                                        : pumpsQuery.isLoading
                                          ? t('incidents.pumpsLoading')
                                          : pumpsQuery.isError || pumpOptions.length === 0
                                            ? t('incidents.noPumps')
                                            : t('incidents.pumpHint')}
                                    </p>
                                    <FieldError name="pompe" message={showError('pompe')} />
                                  </div>
                                )}
                              </div>
                            )}

                            {values.categorie === TICKET_CATEGORIE.AUTRE && (
                              <div className="space-y-2">
                                <Label htmlFor={fieldId('autre_categorie')}>
                                  {t('incidents.autreCategorieLabel')}{' '}
                                  <span className="text-destructive">*</span>
                                </Label>
                                <Input
                                  id={fieldId('autre_categorie')}
                                  value={values.autre_categorie}
                                  placeholder={t('incidents.autreCategoriePlaceholder')}
                                  onChange={(event) =>
                                    updateField('autre_categorie', event.target.value)
                                  }
                                  onBlur={() => validateField('autre_categorie')}
                                  aria-invalid={Boolean(showError('autre_categorie'))}
                                  aria-describedby={describedBy('autre_categorie')}
                                />
                                <FieldError
                                  name="autre_categorie"
                                  message={showError('autre_categorie')}
                                />
                              </div>
                            )}
                          </FieldPanel>
                        </Reveal>
                      </>
                    )}

                    {values.type_incident === TICKET_TYPE_INCIDENT.RECLAMATION && (
                      <div className="space-y-4">
                        <ChoiceCards
                          idPrefix="incident-reclamation-category"
                          legend={t('incidents.reclamationCategoryLabel')}
                          options={reclamationCategorieOptions}
                          value={values.categorie_reclamation}
                          onChange={handleCategorieReclamationChange}
                          error={showError('categorie_reclamation')}
                        />
                        <Reveal
                          show={
                            values.categorie_reclamation !== '' &&
                            values.categorie_reclamation !== RECLAMATION_SUBJECT.AUTRE
                          }
                        >
                          <FieldPanel>
                            {values.categorie_reclamation === RECLAMATION_SUBJECT.TRANSACTION && (
                              <div className="space-y-2">
                                <Label htmlFor={fieldId('transaction_id')}>
                                  {t('incidents.transactionLabel')} <span className="text-destructive">*</span>
                                </Label>
                                <Select
                                  id={fieldId('transaction_id')}
                                  value={values.transaction_id}
                                  disabled={transactionsQuery.isLoading || (transactionsQuery.data ?? []).length === 0}
                                  onChange={(event) => updateField('transaction_id', event.target.value)}
                                  onBlur={() => validateField('transaction_id')}
                                  aria-invalid={Boolean(showError('transaction_id'))}
                                  aria-describedby={describedBy('transaction_id', 'incident-transaction-hint')}
                                  className="w-full"
                                >
                                  <option value="">
                                    {transactionsQuery.isLoading
                                      ? t('incidents.transactionsLoading')
                                      : transactionsQuery.isError
                                        ? t('incidents.transactionsUnavailable')
                                        : (transactionsQuery.data ?? []).length === 0
                                          ? t('incidents.noTransactions')
                                          : t('incidents.transactionPlaceholder')}
                                  </option>
                                  {(transactionsQuery.data ?? []).map((transaction) => (
                                    <option key={transaction.id} value={transaction.id}>
                                      {transactionLabel(transaction)}
                                    </option>
                                  ))}
                                </Select>
                                <p
                                  id="incident-transaction-hint"
                                  className={cn(
                                    'text-xs',
                                    transactionsQuery.isError ||
                                      (!transactionsQuery.isLoading && (transactionsQuery.data ?? []).length === 0)
                                      ? 'text-destructive'
                                      : 'text-muted-foreground',
                                  )}
                                  role={transactionsQuery.isLoading || transactionsQuery.isError || (transactionsQuery.data ?? []).length === 0 ? 'status' : undefined}
                                >
                                  {transactionsQuery.isLoading
                                    ? t('incidents.transactionsLoading')
                                    : transactionsQuery.isError
                                      ? t('incidents.transactionsUnavailable')
                                      : (transactionsQuery.data ?? []).length === 0
                                        ? t('incidents.noTransactionsHint')
                                        : t('incidents.transactionHint')}
                                </p>
                                <FieldError name="transaction_id" message={showError('transaction_id')} />
                              </div>
                            )}
                            {values.categorie_reclamation === RECLAMATION_SUBJECT.PAIEMENT && (
                              <div className="space-y-2">
                                <Label htmlFor={fieldId('paiement_id')}>
                                  {t('incidents.paymentLabel')} <span className="text-destructive">*</span>
                                </Label>
                                <Select
                                  id={fieldId('paiement_id')}
                                  value={values.paiement_id}
                                  disabled={paymentsQuery.isLoading || payments.length === 0}
                                  onChange={(event) => updateField('paiement_id', event.target.value)}
                                  onBlur={() => validateField('paiement_id')}
                                  aria-invalid={Boolean(showError('paiement_id'))}
                                  aria-describedby={describedBy('paiement_id', 'incident-payment-hint')}
                                  className="w-full"
                                >
                                  <option value="">
                                    {paymentsQuery.isLoading
                                      ? t('incidents.paymentsLoading')
                                      : t('incidents.paymentPlaceholder')}
                                  </option>
                                  {payments.map((paiement) => (
                                    <option key={paiement.id} value={paiement.id}>{paiementLabel(paiement)}</option>
                                  ))}
                                  {!paymentsQuery.isLoading && payments.length === 0 && (
                                    <option value="" disabled>{t('incidents.noPayments')}</option>
                                  )}
                                </Select>
                                <p
                                  id="incident-payment-hint"
                                  className={cn(
                                    'text-xs',
                                    paymentsQuery.isError ||
                                      (selectedPayment && !selectedPayment.transaction)
                                      ? 'text-destructive'
                                      : 'text-muted-foreground',
                                  )}
                                >
                                  {paymentsQuery.isError
                                    ? t('incidents.paymentsUnavailable')
                                    : selectedPayment && !selectedPayment.transaction
                                      ? t('incidents.paymentWithoutTransaction')
                                      : t('incidents.paymentHint')}
                                </p>
                                <FieldError name="paiement_id" message={showError('paiement_id')} />
                              </div>
                            )}
                          </FieldPanel>
                        </Reveal>
                      </div>
                    )}

                    {values.type_incident === TICKET_TYPE_INCIDENT.AUTRE && (
                      <FieldPanel>
                        <div className="space-y-2">
                          <Label htmlFor={fieldId('autre')}>
                            {t('incidents.autreLabel')} <span className="text-destructive">*</span>
                          </Label>
                          <Input
                            id={fieldId('autre')}
                            value={values.autre}
                            placeholder={t('incidents.autrePlaceholder')}
                            onChange={(event) => updateField('autre', event.target.value)}
                            onBlur={() => validateField('autre')}
                            aria-invalid={Boolean(showError('autre'))}
                            aria-describedby={describedBy('autre')}
                          />
                          <FieldError name="autre" message={showError('autre')} />
                        </div>
                      </FieldPanel>
                    )}
                  </section>

                  {/* ─── Bloc 3 : description et pièce jointe ─── */}
                  <section className="space-y-5 border-t pt-6">
                    <div className="space-y-2">
                      <Label htmlFor={fieldId('description')}>
                        {t('incidents.descriptionLabel')}{' '}
                        <span className="text-destructive">*</span>
                      </Label>
                      <Textarea
                        id={fieldId('description')}
                        value={values.description}
                        rows={6}
                        placeholder={t('incidents.descriptionPlaceholder')}
                        onChange={(event) => updateField('description', event.target.value)}
                        onBlur={() => validateField('description')}
                        aria-invalid={Boolean(showError('description'))}
                        aria-describedby={describedBy('description', 'incident-description-hint')}
                      />
                      <p id="incident-description-hint" className="text-muted-foreground text-xs">
                        {t('incidents.descriptionHint')}
                      </p>
                      <FieldError name="description" message={showError('description')} />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor={fieldId('piece_jointe')}>
                        {t('incidents.attachmentLabel')}
                      </Label>

                      <label
                        htmlFor={fieldId('piece_jointe')}
                        onDragOver={(event) => {
                          event.preventDefault()
                          setDragging(true)
                        }}
                        onDragLeave={() => setDragging(false)}
                        onDrop={handleDrop}
                        className={cn(
                          'flex cursor-pointer items-center gap-3 rounded-lg border border-dashed p-4 transition-colors',
                          'focus-within:border-ring focus-within:ring-ring focus-within:ring-[3px]',
                          dragging
                            ? 'border-primary bg-primary/5'
                            : 'hover:border-primary/50 hover:bg-accent/40',
                          showError('piece_jointe') && 'border-destructive/60',
                        )}
                      >
                        <span className="bg-muted text-muted-foreground flex size-10 shrink-0 items-center justify-center rounded-md">
                          <Upload className="size-5" aria-hidden="true" />
                        </span>
                        <span className="min-w-0 space-y-0.5">
                          <span className="block text-sm font-medium">
                            {t('incidents.attachmentCta')}
                          </span>
                          <span
                            id="incident-file-hint"
                            className="text-muted-foreground block text-xs"
                          >
                            {t('incidents.attachmentHint')}
                          </span>
                        </span>
                        <input
                          id={fieldId('piece_jointe')}
                          type="file"
                          accept={`${ACCEPTED_FILE_EXTENSIONS},${ACCEPTED_FILE_TYPES.join(',')}`}
                          className="sr-only"
                          onChange={handleFileChange}
                          aria-invalid={Boolean(showError('piece_jointe'))}
                          aria-describedby={describedBy('piece_jointe', 'incident-file-hint')}
                        />
                      </label>
                      <FieldError name="piece_jointe" message={showError('piece_jointe')} />

                      {values.piece_jointe && (
                        <div className="flex items-center gap-3 rounded-md border p-3">
                          {previewUrl ? (
                            <img
                              src={previewUrl}
                              className="size-14 shrink-0 rounded-md object-cover"
                              alt={t('incidents.filePreview')}
                            />
                          ) : (
                            <span className="bg-muted flex size-14 shrink-0 items-center justify-center rounded-md">
                              {values.piece_jointe.type === 'application/pdf' ? (
                                <FileText className="text-muted-foreground size-6" aria-hidden="true" />
                              ) : (
                                <Paperclip className="text-muted-foreground size-6" aria-hidden="true" />
                              )}
                            </span>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">{values.piece_jointe.name}</p>
                            <p className="text-muted-foreground text-xs">
                              {formatFileSize(values.piece_jointe.size)}
                            </p>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={t('incidents.removeFile')}
                            onClick={() => {
                              applyFile(null)
                              setErrors((current) => ({ ...current, piece_jointe: '' }))
                            }}
                          >
                            <X className="size-4" aria-hidden="true" />
                          </Button>
                        </div>
                      )}
                    </div>
                  </section>
                </div>
              </Reveal>
            </CardContent>
          </Card>

          {apiError && (
            <div
              role="alert"
              className="border-destructive/40 bg-destructive/5 text-destructive flex items-start gap-3 rounded-lg border p-4 text-sm"
            >
              <AlertCircle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
              <p>{apiError}</p>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" disabled={createIncident.isPending} className="min-w-40">
              {createIncident.isPending ? (
                <>
                  <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                  {t('incidents.submitting')}
                </>
              ) : (
                t('incidents.submit')
              )}
            </Button>
          </div>
        </form>
      )}
    </div>
  )
}
