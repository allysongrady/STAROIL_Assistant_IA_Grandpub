// Configuration centralisée des modes de paiement du formulaire « Payer une commande ».
//
// Source des noms de champs / formats : swagger OpenAPI (GET /api/v1/schema/,
// opération POST /api/v1/finance/paiements/, schéma PaiementCreateRequest).
// - carte_quatre_derniers_chiffres : string nullable, pattern ^\d{4}$, maxLength 4
// - reference_externe : string nullable, maxLength 128
// - telephone_payeur : string nullable, maxLength 20, pattern ^\+?[0-9][0-9\s\-\(\)]{5,18}[0-9]$
// - fournisseur_paiement : string nullable, maxLength 64 (aucune énumération/options exposée dans le swagger)
// - date_echeance : string date (YYYY-MM-DD) nullable
// - preuve_paiement : binary (fichier)
//
// Les modes sont identifiés par leur CODE référentiel (GET /api/v1/core/modes-paiement/),
// jamais par le libellé affiché.

export type PaymentModeCode = 'CARTE' | 'TICKET' | 'MOBILE_MONEY' | 'ESPECES' | 'CREDIT'

export type PaymentModeField =
  | 'carte_quatre_derniers_chiffres'
  | 'reference_externe'
  | 'telephone_payeur'
  | 'fournisseur_paiement'
  | 'date_echeance'

export interface PaymentFieldValues {
  carte_quatre_derniers_chiffres: string
  reference_externe: string
  telephone_payeur: string
  fournisseur_paiement: string
  date_echeance: string
}

export type PaymentFieldErrors = Partial<Record<keyof PaymentFieldValues, string>>

export interface PaymentModeConfig {
  code: PaymentModeCode
  /** Champs spécifiques affichés pour ce mode (hors montant général et justificatif). */
  fields: PaymentModeField[]
  /** true => justificatif (preuve_paiement) obligatoire pour ce mode. */
  preuveRequired: boolean
  /**
   * Options du select fournisseur_paiement.
   * NOTE (swagger) : aucune liste/énumération d'options n'est définie pour
   * `fournisseur_paiement` dans le schéma API ; les valeurs acceptées doivent
   * être confirmées côté backend.
   */
  fournisseurOptions: ReadonlyArray<{ value: string; label: string }>
}

export const PAYMENT_MODE_CONFIGS: Record<PaymentModeCode, PaymentModeConfig> = {
  CARTE: {
    code: 'CARTE',
    fields: ['carte_quatre_derniers_chiffres'],
    preuveRequired: false,
    fournisseurOptions: [],
  },
  TICKET: {
    code: 'TICKET',
    fields: ['reference_externe'],
    preuveRequired: false,
    fournisseurOptions: [],
  },
  MOBILE_MONEY: {
    code: 'MOBILE_MONEY',
    fields: ['telephone_payeur', 'fournisseur_paiement', 'reference_externe'],
    preuveRequired: false,
    fournisseurOptions: [],
  },
  ESPECES: {
    code: 'ESPECES',
    fields: [],
    preuveRequired: true,
    fournisseurOptions: [],
  },
  CREDIT: {
    code: 'CREDIT',
    fields: ['date_echeance'],
    preuveRequired: false,
    fournisseurOptions: [],
  },
}

export const PAYMENT_MODE_CODES = Object.keys(PAYMENT_MODE_CONFIGS) as PaymentModeCode[]

export function normalizePaymentModeCode(code: string | null | undefined): PaymentModeCode | null {
  if (!code) return null
  const normalized = code.trim().toUpperCase()
  return (PAYMENT_MODE_CODES as string[]).includes(normalized)
    ? (normalized as PaymentModeCode)
    : null
}

export function getPaymentModeConfig(code: string | null | undefined): PaymentModeConfig | null {
  const normalized = normalizePaymentModeCode(code)
  return normalized ? PAYMENT_MODE_CONFIGS[normalized] : null
}

export function createEmptyPaymentFieldValues(): PaymentFieldValues {
  return {
    carte_quatre_derniers_chiffres: '',
    reference_externe: '',
    telephone_payeur: '',
    fournisseur_paiement: '',
    date_echeance: '',
  }
}

export function parseAmountInput(value: string): number | null {
  const normalized = value.trim().replace(/\s/g, '').replace(',', '.')
  if (!normalized) return null
  const parsed = Number(normalized)
  return Number.isFinite(parsed) ? parsed : null
}

export function formatDecimalForPayload(value: number): string {
  // Évite la notation exponentielle ; laisse le backend normaliser si besoin.
  if (!Number.isFinite(value)) return ''
  const rounded = Math.round((value + Number.EPSILON) * 100) / 100
  return String(rounded)
}

export function todayIsoDate(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/** Valide les champs spécifiques d'un mode. Retourne les erreurs par champ. */
export function validatePaymentModeFields(
  code: PaymentModeCode,
  values: PaymentFieldValues,
  t: (key: string, defaultValue?: string, options?: Record<string, unknown>) => string,
): PaymentFieldErrors {
  const errors: PaymentFieldErrors = {}

  switch (code) {
    case 'CARTE': {
      const digits = values.carte_quatre_derniers_chiffres.trim()
      if (!/^\d{4}$/.test(digits)) {
        errors.carte_quatre_derniers_chiffres = t(
          'common.payModal.errors.cardLast4',
          'Saisissez exactement les 4 derniers chiffres.',
        )
      }
      break
    }
    case 'TICKET': {
      if (!values.reference_externe.trim()) {
        errors.reference_externe = t(
          'common.payModal.errors.referenceRequired',
          'La référence externe est obligatoire.',
        )
      }
      break
    }
    case 'MOBILE_MONEY': {
      if (!values.telephone_payeur.trim()) {
        errors.telephone_payeur = t(
          'common.payModal.errors.phoneRequired',
          'Le numéro de téléphone du payeur est obligatoire.',
        )
      }
      if (!values.fournisseur_paiement.trim()) {
        errors.fournisseur_paiement = t(
          'common.payModal.errors.providerRequired',
          'Sélectionnez un fournisseur de paiement.',
        )
      }
      if (!values.reference_externe.trim()) {
        errors.reference_externe = t(
          'common.payModal.errors.referenceRequired',
          'La référence externe est obligatoire.',
        )
      }
      break
    }
    case 'CREDIT': {
      const date = values.date_echeance.trim()
      if (!date) {
        errors.date_echeance = t(
          'common.payModal.errors.dueDateRequired',
          'La date d’échéance est obligatoire.',
        )
      } else if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        errors.date_echeance = t(
          'common.payModal.errors.dueDateFormat',
          'Format de date invalide (AAAA-MM-JJ).',
        )
      } else if (date < todayIsoDate()) {
        errors.date_echeance = t(
          'common.payModal.errors.dueDatePast',
          'La date d’échéance doit être aujourd’hui ou ultérieure.',
        )
      }
      break
    }
  }

  return errors
}

/** Champs du mode à inclure dans le payload (noms API swagger). */
export function buildModePayloadEntries(
  code: PaymentModeCode,
  values: PaymentFieldValues,
): Array<[string, string]> {
  const entries: Array<[string, string]> = []
  switch (code) {
    case 'CARTE':
      entries.push(['carte_quatre_derniers_chiffres', values.carte_quatre_derniers_chiffres.trim()])
      break
    case 'TICKET':
      entries.push(['reference_externe', values.reference_externe.trim()])
      break
    case 'MOBILE_MONEY':
      entries.push(['telephone_payeur', values.telephone_payeur.trim()])
      entries.push(['fournisseur_paiement', values.fournisseur_paiement.trim()])
      entries.push(['reference_externe', values.reference_externe.trim()])
      break
    case 'ESPECES':
      break
    case 'CREDIT':
      entries.push(['date_echeance', values.date_echeance.trim()])
      break
  }
  return entries.filter(([, value]) => value !== '')
}
