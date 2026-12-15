// Formulaire unifié de commande de CARTE (une seule étape, sans stepper).
//
// Payload strict de POST /api/v1/clients/commandes/ :
//   client (utilisateur connecté, auto), type_commande (int, référentiel API),
//   montant_total (décimal), devise_id (int, référentiel API),
//   mode_paiement (int, référentiel API), statut_commande (optionnel : défaut
//   serveur), reference_paiement (si le mode l'exige),
//   date_commande (jour ISO auto).
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Dropdown } from 'primereact/dropdown'
import { InputNumber } from 'primereact/inputnumber'
import { InputText } from 'primereact/inputtext'
import { Button as PrimeButton } from 'primereact/button'
import { Message } from 'primereact/message'
import { useAuthStore } from '@/store'
import { useToast } from '@/components/ui/toast'
import { Modal } from '@/components/ui/modal'
import { cn } from '@/lib/utils'
import { referentielLabel } from '../constants'
import {
  useCreerCommande,
  useDevises,
  useModifierCommande,
  useModesPaiement,
  useStatutsCommande,
  useTypesCommande,
  usePrixCarburant,
} from '../hooks'
import type { Commande, CommandeCreateValues } from '../types'

const numberFormat = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })

interface FormState {
  /** Clé « typeCarburantId:deviseId » de l'option de prix choisie. */
  prix_key: string | null
  montant: number | null
  devise: number | null
  reference_paiement: string
}

function initialFormState(commande: Commande | null): FormState {
  return {
    prix_key:
      commande?.type_carburant != null && commande.devise != null
        ? `${commande.type_carburant}:${commande.devise}`
        : null,
    montant: commande?.montant ?? null,
    devise: commande?.devise ?? null,
    reference_paiement: commande?.reference_paiement ?? '',
  }
}

interface CommandeFormProps {
  isEdit: boolean
  commande: Commande | null
  onClose: () => void
  onSuccess?: (commande: Commande) => void
}

function CommandeForm({ isEdit, commande, onClose, onSuccess }: CommandeFormProps) {
  const { t } = useTranslation()
  const { success, error: toastError } = useToast()
  const clientId = useAuthStore((state) => state.user?.clientId)
  const typesQuery = useTypesCommande()
  const prixCarburantQuery = usePrixCarburant()
  const modesQuery = useModesPaiement()
  const statutsQuery = useStatutsCommande()
  const devisesQuery = useDevises()
  const createMutation = useCreerCommande()
  const editMutation = useModifierCommande()

  const [form, setForm] = useState<FormState>(() => initialFormState(commande))
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitError, setSubmitError] = useState<string | null>(null)

  const setField = <K extends keyof FormState>(name: K, value: FormState[K]) => {
    setForm((previous) => ({ ...previous, [name]: value }))
    setSubmitError(null)
    setErrors((previous) => {
      if (!previous[name]) return previous
      const next = { ...previous }
      delete next[name]
      return next
    })
  }

  // Seules les commandes de CARTE sont possibles (les tickets sont supprimés) :
  // le type de commande est déduit du référentiel, il n'est pas saisi par le client.
  const carteType = (typesQuery.data ?? []).find((item) =>
    /CART(?:E|ES)/.test(`${item.code} ${item.description ?? ''}`.toUpperCase()),
  )
  const typeCommandeId = carteType?.id ?? null
  const typeCommandeLabel = carteType ? referentielLabel(carteType) : ''

  // Options du carburant construites depuis /reseau/prix-carburants/ :
  // « code — prix unitaire devise » (ex. « Fioul — 5 000 CDF »), une option par couple type/devise.
  const seenPrix = new Set<string>()
  const typeCarburantOptions: {
    value: string
    label: string
    typeCarburant: number
    devise: number
    deviseCode: string
    price: number
  }[] = []
  for (const item of prixCarburantQuery.data ?? []) {
    const price = Number(item.prix_unitaire)
    const key = `${item.type_carburant}:${item.devise}`
    if (!Number.isFinite(price) || price <= 0 || seenPrix.has(key)) continue
    seenPrix.add(key)
    typeCarburantOptions.push({
      value: key,
      label: `${item.type_carburant_code} — ${numberFormat.format(price)} ${item.devise_code}`,
      typeCarburant: item.type_carburant,
      devise: item.devise,
      deviseCode: item.devise_code,
      price,
    })
  }
  const deviseOptions = (devisesQuery.data ?? []).map((item) => ({
    value: item.id,
    label: item.code || String(item.id),
  }))
  const selectedCurrency =
    deviseOptions.find((option) => option.value === form.devise)?.label || 'BIF'
  const selectedFuel =
    typeCarburantOptions.find((option) => option.value === form.prix_key) ?? null
  // La création doit explicitement démarrer « En attente » pour ne pas
  // laisser le Back appliquer son statut par défaut (« Brouillon »).
  const statutEnAttente =
    (statutsQuery.data ?? []).find(
      (item) => item.code.trim().toUpperCase() === 'EN_ATTENTE',
    )?.id ?? null

  const showReference = false

  // Volume (L) = montant saisi / prix unitaire au litre du couple carburant/devise choisi.
  const unitPrice = selectedFuel?.price ?? null
  const currencyMismatch =
    selectedFuel !== null && form.devise !== null && form.devise !== selectedFuel.devise
  const estimatedLiters =
    unitPrice !== null &&
    Number.isFinite(unitPrice) &&
    unitPrice > 0 &&
    !currencyMismatch &&
    form.montant !== null &&
    form.montant > 0
      ? form.montant / unitPrice
      : null

  const handleSubmit = () => {
    const client = typeof clientId === 'string' && clientId !== '' ? clientId : null
    const nextErrors: Record<string, string> = {}

    if (client === null) nextErrors.config = t('commandesClient.form.missingClient')
    if (typeCommandeId === null) {
      nextErrors.type = typesQuery.isError
        ? 'Impossible de récupérer le type de commande.'
        : 'Le type de commande « Carte » est absent du référentiel.'
    }
    if (selectedFuel === null) nextErrors.prix_key = t('common.required')
    if (currencyMismatch) nextErrors.devise = t('commandesClient.form.currencyMismatch')
    if (form.montant === null || !(form.montant > 0)) {
      nextErrors.montant = t('commandesClient.form.invalidAmount')
    }
    if (form.devise === null) nextErrors.devise = t('common.required')
    // if (form.mode_paiement === null) nextErrors.mode = t('common.required')
    if (showReference && form.reference_paiement.trim() === '') {
      nextErrors.reference = t('common.required')
    }
    if (!isEdit && statutEnAttente === null) {
      nextErrors.statut = statutsQuery.isError
        ? 'Impossible de récupérer le statut EN_ATTENTE.'
        : 'Le statut EN_ATTENTE est absent du référentiel.'
    }

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    // Les contrôles ci-dessus garantissent que ces valeurs ne sont pas nulles ;
    // on rétrécit les types pour TypeScript.
    if (
      client === null ||
      typeCommandeId === null ||
      selectedFuel === null ||
      currencyMismatch ||
      form.montant === null ||
      form.devise === null
    ) {
      return
    }

    const values: CommandeCreateValues = {
      client,
      type_commande: typeCommandeId,
      montant_total: String(form.montant),
      devise_id: form.devise,
      statut_commande: isEdit ? null : statutEnAttente,
      reference_paiement: showReference ? form.reference_paiement.trim() || null : null,
      date_commande: new Date().toISOString(),
      type_carburant: selectedFuel.typeCarburant,
      volume_estime: estimatedLiters,
    }

    const handleSuccess = (result: Commande) => {
      success(t(isEdit ? 'commandesClient.form.updated' : 'commandesClient.form.created'))
      onSuccess?.(result)
      onClose()
    }
    const handleError = (mutationError: unknown) => {
      const message =
        mutationError instanceof Error ? mutationError.message : t('commandesClient.form.error')
      setSubmitError(message)
      toastError(message)
    }

    if (isEdit && commande) {
      editMutation.mutate(
        { id: commande.id, values },
        { onSuccess: handleSuccess, onError: handleError },
      )
    } else {
      createMutation.mutate(values, { onSuccess: handleSuccess, onError: handleError })
    }
  }

  const submitting = createMutation.isPending || editMutation.isPending
  // Le référentiel du statut doit être chargé pour envoyer EN_ATTENTE à la
  // création. Types et modes restent également nécessaires au formulaire.
  const referencesFailed =
    typesQuery.isError || modesQuery.isError || (!isEdit && statutsQuery.isError)
  const formLoading = submitting || (!isEdit && statutsQuery.isLoading)

  return (
    <div className="commande-step">
      {referencesFailed ? (
        <Message
          severity="error"
          className="commande-message"
          text={t('commandesClient.form.referencesError')}
        />
      ) : null}
      {!isEdit && (statutsQuery.isError || (!statutsQuery.isLoading && statutEnAttente === null)) ? (
        <Message
          severity="error"
          className="commande-message"
          text={t('commandesClient.form.pendingStatusUnavailable')}
        />
      ) : null}
      {submitError ? (
        <Message severity="error" className="commande-message" text={submitError} />
      ) : null}
      {errors.statut ? (
        <Message severity="error" className="commande-message" text={errors.statut} />
      ) : null}

      {/* Type de commande : toujours CARTE pour l'espace client (non modifiable). */}
      <div className="commande-field">
        <label className="commande-label" htmlFor="commande-type">
          {t('commandesClient.fields.type')}
        </label>
        <InputText
          id="commande-type"
          value={typesQuery.isLoading ? t('commandesClient.form.loading') : typeCommandeLabel}
          readOnly
          disabled
          className={cn('commande-control w-full', errors.type && 'p-invalid')}
        />
        {errors.type ? <small className="commande-error">{errors.type}</small> : null}
      </div>

      {/* Type de carburant : obligatoire. Le hook fournit le prix utilisé pour calculer le volume. */}
      <div className="commande-field">
        <label className="commande-label" htmlFor="commande-type-carburant">
          {t('commandesClient.fields.typeCarburant')}
          <span className="text-destructive">*</span>
        </label>
        <Dropdown
          inputId="commande-type-carburant"
          value={form.prix_key}
          options={typeCarburantOptions}
          optionLabel="label"
          optionValue="value"
          placeholder={t('commandesClient.form.selectTypeCarburant')}
          disabled={prixCarburantQuery.isLoading || prixCarburantQuery.isError}
          loading={prixCarburantQuery.isLoading}
          appendTo={() => document.body}
          panelClassName="commande-form-panel"
          className={cn('commande-control', errors.prix_key && 'p-invalid')}
          onChange={(event) => {
            const key = typeof event.value === 'string' ? event.value : null
            setField('prix_key', key)
            // La devise de la commande suit celle du prix choisi.
            const option = typeCarburantOptions.find(
              (item) => item.value === key,
            )
            if (option) setField('devise', option.devise)
          }}
        />
        {errors.prix_key ? <small className="commande-error">{errors.prix_key}</small> : null}
        {prixCarburantQuery.isError ? (
          <small className="commande-error">{t('commandesClient.form.prixCarburantError')}</small>
        ) : null}
      </div>

      {/* MONTANT_DEVISE_COMBINE : champ combiné montant (input) + devise (select) en un seul bloc.
          Les deux valeurs restent séparées dans le state (form.montant / form.devise). */}
      <div className="commande-field">
        <label className="commande-label" htmlFor="commande-montant">
          {t('commandesClient.fields.amount')}
          <span className="text-destructive">*</span>
        </label>
        <div
          className={cn(
            'flex h-9 w-full items-stretch overflow-hidden rounded-[5px] border border-input bg-transparent shadow-xs',
            'focus-within:ring-2 focus-within:ring-ring',
            (errors.montant || errors.devise) && 'border-destructive',
          )}
        >
          <InputNumber
            inputId="commande-montant"
            value={form.montant}
            mode="decimal"
            locale="fr-FR"
            minFractionDigits={selectedCurrency.toUpperCase() === 'BIF' ? 0 : 2}
            maxFractionDigits={selectedCurrency.toUpperCase() === 'BIF' ? 0 : 2}
            min={0}
            placeholder="0"
            className="min-w-0 flex-1"
            inputClassName="!h-full !w-full !rounded-none !border-0 !bg-transparent !shadow-none !outline-none"
            onValueChange={(event) => setField('montant', event.value ?? null)}
          />
          <span className="w-px self-stretch bg-input" aria-hidden="true" />
          <Dropdown
            inputId="commande-devise"
            aria-label={t('commandesClient.fields.devise')}
            value={form.devise}
            options={deviseOptions}
            optionLabel="label"
            optionValue="value"
            placeholder={
              devisesQuery.isLoading
                ? t('commandesClient.form.loading')
                : deviseOptions[0]?.label ?? t('commandesClient.form.selectDevise')
            }
            disabled={devisesQuery.isLoading || devisesQuery.isError}
            loading={devisesQuery.isLoading}
            appendTo={() => document.body}
            panelClassName="commande-form-panel"
            className={cn(
              '!h-full !w-24 shrink-0 !rounded-none !border-0 !bg-transparent !shadow-none',
              '[&_.p-dropdown-label]:!rounded-none [&_.p-dropdown-label]:!border-0 [&_.p-dropdown-label]:!bg-transparent [&_.p-dropdown-label]:!shadow-none [&_.p-dropdown-label]:!outline-none',
              '[&_.p-dropdown-trigger]:!bg-transparent',
            )}
            onChange={(event) => setField('devise', (event.value as number | null) ?? null)}
          />
        </div>
        {errors.montant ? <small className="commande-error">{errors.montant}</small> : null}
        {errors.devise ? <small className="commande-error">{errors.devise}</small> : null}
        {devisesQuery.isError ? (
          <small className="commande-error">{t('commandesClient.form.devisesError')}</small>
        ) : null}
      </div>

      {/* Volume correspondant au montant. Source des prix : /api/v1/reseau/prix-carburants/ */}
      <div className="commande-field">
        <span className="commande-label">{t('commandesClient.fields.volume')}</span>
        <div
          className="flex min-h-9 w-full items-center justify-between rounded-[5px] border border-input bg-muted/40 px-3 py-1.5 text-sm"
          aria-live="polite"
        >
          <span className="font-semibold">
            {estimatedLiters !== null ? `${numberFormat.format(estimatedLiters)} L` : '0 L'}
          </span>
          {selectedFuel ? (
            <span className="text-xs text-muted-foreground">
              {t('commandesClient.form.unitPrice')} : {numberFormat.format(selectedFuel.price)}{' '}
              {selectedFuel.deviseCode}/L
            </span>
          ) : null}
        </div>
        {currencyMismatch ? (
          <small className="commande-error">{t('commandesClient.form.currencyMismatch')}</small>
        ) : null}
      </div>

      {/* <div className="commande-field">
        <label className="commande-label" htmlFor="commande-mode">
          {t('commandesClient.fields.mode')}
          <span className="text-destructive">*</span>
        </label> */}
        {/* <Dropdown
          inputId="commande-mode"
          value={form.mode_paiement}
          options={modeOptions}
          optionLabel="label"
          optionValue="value"
          placeholder={t('commandesClient.form.selectMode')}
          disabled={modesQuery.isLoading || modesQuery.isError}
          loading={modesQuery.isLoading}
          appendTo={() => document.body}
          panelClassName="commande-form-panel"
          className={cn('commande-control', errors.mode && 'p-invalid')}
          onChange={(event) => setField('mode_paiement', (event.value as number | null) ?? null)}
        />
        // {errors.mode ? <small className="commande-error">{errors.mode}</small> : null} */}
      {/* </div> */}

      {showReference ? (
        <div className="commande-field">
          <label className="commande-label" htmlFor="commande-reference">
            {t('commandesClient.fields.reference')}
            <span className="text-destructive">*</span>
          </label>
          <InputText
            id="commande-reference"
            value={form.reference_paiement}
            onChange={(event) => setField('reference_paiement', event.target.value)}
            className={cn('commande-control w-full', errors.reference && 'p-invalid')}
          />
          {errors.reference ? <small className="commande-error">{errors.reference}</small> : null}
        </div>
      ) : null}

      {errors.config ? (
        <Message severity="error" className="commande-message" text={errors.config} />
      ) : null}

      <footer className="commande-step-actions">
        <PrimeButton
          type="button"
          label={t('commandesClient.nav.submit')}
          icon="pi pi-send"
          iconPos="right"
          loading={formLoading}
          disabled={formLoading}
          onClick={handleSubmit}
        />
      </footer>
    </div>
  )
}

interface CommandeFormDialogProps {
  open: boolean
  /** Commande à modifier. Absente/null => création. */
  commande?: Commande | null
  onClose: () => void
  onSuccess?: (commande: Commande) => void
}

export function CommandeFormDialog({
  open,
  commande = null,
  onClose,
  onSuccess,
}: CommandeFormDialogProps) {
  const { t } = useTranslation()
  const isEdit = Boolean(commande)

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t(isEdit ? 'commandesClient.editTitle' : 'commandesClient.newTitle')}
      description={t(isEdit ? 'commandesClient.editSubtitle' : 'commandesClient.newSubtitle')}
      scrollable={false}
      className="commande-form max-w-lg"
    >
      <CommandeForm
        key={commande?.id ?? 'new'}
        isEdit={isEdit}
        commande={commande}
        onClose={onClose}
        onSuccess={onSuccess}
      />
    </Modal>
  )
}
