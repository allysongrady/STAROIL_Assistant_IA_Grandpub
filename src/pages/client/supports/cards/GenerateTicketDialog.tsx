// Création d'un ticket électronique À PARTIR D'UNE CARTE.
//
// Backend : POST /clients/supports/ (BackofficeSupportViewSet)
//   - `numero_carte` est OBLIGATOIRE : référence de la carte parente.
//   - Le serveur génère `numero_unique` (STAR-…) et `qr_code_data`
//     (UUID du support — c'est lui que les transactions résolvent via
//     POST /ventes/transactions/verifier-qr/ — rien à générer côté front).
//   - `vehicule` porte l'affectation conducteur : Support n'a pas de FK
//     conducteur, on envoie le véhicule du conducteur choisi.
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { InputNumber } from 'primereact/inputnumber'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Modal, ModalFooter } from '@/components/ui/modal'
import { useToast } from '@/components/ui/toast'
import {
  useCreateClientSupport,
  useStatutsSupportRef,
  useTypesSupportRef,
} from '@/services/queries'
import { useConducteurList } from '@/pages/client/flotte/drivers/hooks'
import { useDevises, usePrixCarburant } from '@/pages/client/commandes/hooks'
import type { BackofficeSupport, ClientSupportPayload } from '@/services/supports'

/** Carte source sélectionnable pour émettre le ticket. */
export interface TicketSourceCard {
  /** Référence carte envoyée dans `numero_carte` (obligatoire backend). */
  numeroCarte: string
  /** Libellé affiché dans le sélecteur. */
  label: string
  typeCarburant?: number | null
  devise?: number | null
  soldeMontant?: number | null
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Cartes sources disponibles (commandes de type carte + supports carte). */
  sourceCards: TicketSourceCard[]
  /** Carte pré-sélectionnée quand on ouvre depuis une ligne précise. */
  preselectedNumeroCarte?: string | null
  /**
   * Le particulier n'a ni conducteur ni flotte dans son parcours : aucun appel
   * à /flotte/conducteurs/ et `vehicule` reste null dans le payload.
   */
  mode?: 'entreprise' | 'particulier'
  onCreated?: (support: BackofficeSupport | null) => void
}

const VALIDITE_OPTIONS = [1, 7, 30, 90]
const numberFormat = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })
const MAX_VOLUME = 9_999_999.999

const norm = (value?: string | null) => (value ?? '').trim().toUpperCase()

export function GenerateTicketDialog(props: Props) {
  const { t } = useTranslation()
  return (
    <Modal
      open={props.open}
      onClose={() => props.onOpenChange(false)}
      title={t('cardsTickets.generateTicketTitle')}
      description={t('cardsTickets.generateTicketDesc')}
      bodyClassName="px-0 pb-0"
      className="rounded-2xl sm:max-w-lg"
    >
      {/* Monté uniquement à l'ouverture : l'état du formulaire repart à zéro. */}
      {props.open && <TicketForm {...props} />}
    </Modal>
  )
}

/** Sélecteur de conducteur : uniquement monté dans le parcours entreprise. */
function ConducteurSelector({
  value,
  onChange,
}: {
  value: string
  onChange: (id: string, vehicule: string | null) => void
}) {
  const { t } = useTranslation()
  const { data: conducteursPage } = useConducteurList({
    est_actif: true,
    no_pagination: true,
  })
  const conducteurs = conducteursPage?.results ?? []

  return (
    <div className="grid gap-2">
      <Label htmlFor="ticket-conducteur">{t('cardsTickets.conducteur')}</Label>
      <Select
        id="ticket-conducteur"
        value={value}
        onChange={(event) => {
          const conducteur = conducteurs.find((item) => item.id === event.target.value)
          onChange(event.target.value, conducteur?.vehicule ?? null)
        }}
      >
        <option value="">{t('cardsTickets.noConducteur')}</option>
        {conducteurs.map((conducteur) => (
          <option key={conducteur.id} value={conducteur.id}>
            {[conducteur.nom, conducteur.prenom].filter(Boolean).join(' ')}
            {conducteur.telephone ? ` — ${conducteur.telephone}` : ''}
          </option>
        ))}
      </Select>
    </div>
  )
}

function TicketForm({
  onOpenChange,
  sourceCards,
  preselectedNumeroCarte,
  mode = 'entreprise',
  onCreated,
}: Props) {
  const { t } = useTranslation()
  const { toast } = useToast()
  const create = useCreateClientSupport()
  const { data: typesSupport = [] } = useTypesSupportRef()
  const { data: statutsSupport = [] } = useStatutsSupportRef()
  const { data: prixCarburants = [] } = usePrixCarburant()
  const { data: devises = [] } = useDevises()

  const [numeroCarte, setNumeroCarte] = useState(
    () => preselectedNumeroCarte ?? sourceCards[0]?.numeroCarte ?? '',
  )
  const [conducteurId, setConducteurId] = useState('')
  const [vehicule, setVehicule] = useState<string | null>(null)
  const [amount, setAmount] = useState<number | null>(null)
  const [volume, setVolume] = useState('')
  const [validityDays, setValidityDays] = useState('30')
  const [error, setError] = useState('')
  const selectedCard = sourceCards.find((card) => card.numeroCarte === numeroCarte)
  const currencyCode = devises.find((devise) => devise.id === selectedCard?.devise)?.code ||
    devises.find((devise) => devise.id === selectedCard?.devise)?.symbole || 'BIF'
  // Même règle que le formulaire de commande : associer le prix au couple
  // carburant/devise de la carte, puis diviser le montant par le prix au litre.
  const selectedFuelId = Number(selectedCard?.typeCarburant)
  const selectedCurrencyId = selectedCard?.devise == null ? null : Number(selectedCard.devise)
  const prixUnitaire = prixCarburants
    .filter((prix) =>
      Number(prix.type_carburant) === selectedFuelId &&
      (selectedCurrencyId == null || Number(prix.devise) === selectedCurrencyId),
    )
    .map((prix) => Number(prix.prix_unitaire))
    .find((prix) => Number.isFinite(prix) && prix > 0) ?? null
  const estimatedVolume =
    prixUnitaire !== null &&
    Number.isFinite(prixUnitaire) &&
    prixUnitaire > 0 &&
    amount !== null &&
    amount > 0
      ? Number((amount / prixUnitaire).toFixed(2))
      : null
  const amountLimitError =
    amount != null &&
    selectedCard?.soldeMontant != null &&
    amount > selectedCard.soldeMontant
      ? t('cardsTickets.errorAmountExceedsBalance')
      : ''

  // Type ticket : le backend force TICKET_ELECTRONIQUE, mais le serializer
  // exige le champ — on envoie l'id du type TICKET* du référentiel.
  const typeTicketId = useMemo(() => {
    const exact = typesSupport.find((x) => norm(x.code) === 'TICKET_ELECTRONIQUE')
    if (exact) return exact.id
    const any = typesSupport.find((x) => norm(x.code).includes('TICKET'))
    return any?.id ?? null
  }, [typesSupport])

  // Statut initial : ACTIF (le support créé doit être utilisable en scan QR).
  const statutActifId = useMemo(() => {
    const exact = statutsSupport.find((x) => norm(x.code) === 'ACTIF')
    return exact?.id ?? null
  }, [statutsSupport])

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')

    const montant = amount
    const rawVolume = estimatedVolume ?? (volume.trim() ? Number(volume) : null)
    const vol = rawVolume != null && Number.isFinite(rawVolume)
      ? Number(rawVolume.toFixed(3))
      : null
    if (!numeroCarte) {
      setError(t('cardsTickets.errorCardRequired'))
      return
    }
    if ((montant == null || Number.isNaN(montant)) && (vol == null || Number.isNaN(vol))) {
      setError(t('cardsTickets.errorAmountOrVolume'))
      return
    }
    if (
      montant != null &&
      selectedCard?.soldeMontant != null &&
      montant > selectedCard.soldeMontant
    ) {
      return
    }
    if (vol != null && vol > MAX_VOLUME) {
      setError(t('cardsTickets.errorVolumeTooLarge'))
      return
    }
    if (typeTicketId == null || statutActifId == null) {
      setError(t('common.error'))
      return
    }

    const days = Number(validityDays) || 30
    const now = new Date()
    const expiration = new Date(now)
    expiration.setDate(expiration.getDate() + days)

    const payload: ClientSupportPayload = {
      type_support: typeTicketId,
      numero_carte: numeroCarte,
      vehicule: mode === 'particulier' ? null : vehicule,
      solde_montant: montant != null && !Number.isNaN(montant) ? montant : null,
      solde_volume: vol != null && !Number.isNaN(vol) ? vol : null,
      statut_support: statutActifId,
      date_emission: now.toISOString(),
      date_expiration: expiration.toISOString(),
      est_personnalise: false,
    }

    try {
      const created = await create.mutateAsync(payload)
      toast.success(t('cardsTickets.ticketCreated'))
      onCreated?.(created ?? null)
      onOpenChange(false)
    } catch {
      toast.error(t('common.error'))
    }
  }

  const singleCard = sourceCards.length === 1 && Boolean(preselectedNumeroCarte)

  return (
    <form onSubmit={(e) => void submit(e)}>
      <div className="space-y-4 px-6 py-4">
        {!singleCard && (
          <div className="grid gap-2">
            <Label htmlFor="ticket-card">{t('cardsTickets.sourceCard')}</Label>
            <Select
              id="ticket-card"
              required
              disabled={Boolean(preselectedNumeroCarte)}
              value={numeroCarte}
              onChange={(e) => setNumeroCarte(e.target.value)}
            >
              <option value="">{t('cardsTickets.selectCard')}</option>
              {sourceCards.map((card) => (
                <option key={card.numeroCarte} value={card.numeroCarte}>
                  {card.label}
                </option>
              ))}
            </Select>
          </div>
        )}
        {singleCard && numeroCarte && (
          <p className="text-muted-foreground text-sm">
            {t('cardsTickets.sourceCard')}:{' '}
            <span className="font-mono font-medium">{numeroCarte}</span>
          </p>
        )}
        {mode === 'entreprise' && (
          <ConducteurSelector
            value={conducteurId}
            onChange={(id, nextVehicule) => {
              setConducteurId(id)
              setVehicule(nextVehicule)
            }}
          />
        )}
        <div className="grid items-start gap-4 sm:grid-cols-2">
          <div className="grid min-w-0 self-start gap-2">
            <Label htmlFor="ticket-amount" className="h-5">{t('cardsTickets.amountOr')}</Label>
            <div className="flex h-9 w-full items-stretch overflow-hidden rounded-[5px] border border-input bg-transparent shadow-xs focus-within:ring-2 focus-within:ring-ring">
              <InputNumber
                inputId="ticket-amount"
                value={amount}
                mode="decimal"
                locale="fr-FR"
                minFractionDigits={currencyCode === 'BIF' ? 0 : 2}
                maxFractionDigits={currencyCode === 'BIF' ? 0 : 2}
                min={0}
                max={selectedCard?.soldeMontant ?? undefined}
                onValueChange={(event) => {
                  setAmount(event.value ?? null)
                  setError('')
                }}
                placeholder="0"
                className="min-w-0 flex-1"
                inputClassName="!h-full !w-full !rounded-none !border-0 !bg-transparent !text-center !placeholder:text-center !shadow-none !outline-none"
              />
              <span className="w-px self-stretch bg-input" aria-hidden="true" />
              <span className="flex h-full shrink-0 items-center justify-center px-3 text-sm text-muted-foreground">
                {currencyCode}
              </span>
            </div>
            {amountLimitError && (
              <p className="text-destructive text-sm" role="alert">{amountLimitError}</p>
            )}
          </div>
          <div className="grid min-w-0 self-start gap-2">
            <Label htmlFor="ticket-volume" className="h-5">{t('cardsTickets.volume')}</Label>
            <Input
              id="ticket-volume"
              type={estimatedVolume != null ? 'text' : 'number'}
              inputMode="decimal"
              min="0"
              max={MAX_VOLUME}
              step="0.001"
              value={estimatedVolume != null ? numberFormat.format(estimatedVolume) : volume}
              onChange={(e) => setVolume(e.target.value)}
              readOnly={estimatedVolume != null}
              placeholder="L"
              className="text-center placeholder:text-center"
            />
            {prixUnitaire != null && (
              <span className="text-xs text-muted-foreground">
                {t('commandesClient.form.unitPrice')} : {numberFormat.format(prixUnitaire)} {currencyCode}/L
              </span>
            )}
          </div>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="ticket-validity">{t('cardsTickets.validity')}</Label>
          <Select
            id="ticket-validity"
            value={validityDays}
            onChange={(e) => setValidityDays(e.target.value)}
          >
            {VALIDITE_OPTIONS.map((days) => (
              <option key={days} value={days}>
                {days} {days > 1 ? t('cardsTickets.days') : t('cardsTickets.day')}
              </option>
            ))}
          </Select>
        </div>
        {error && <p className="text-destructive text-sm">{error}</p>}
      </div>
      <ModalFooter className="mt-0 px-6 pb-6">
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
          {t('common.cancel')}
        </Button>
        <Button type="submit" disabled={create.isPending || sourceCards.length === 0 || Boolean(amountLimitError)}>
          {t('cardsTickets.generate')}
        </Button>
      </ModalFooter>
    </form>
  )
}

export default GenerateTicketDialog
