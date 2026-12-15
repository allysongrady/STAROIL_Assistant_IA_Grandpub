import {
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
} from 'react'
import { useTranslation } from 'react-i18next'
import { isValidPhoneNumber } from 'libphonenumber-js/max'
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Car,
  IdCard,
  LoaderCircle,
  Mail,
  Phone,
  Save,
  Send,
  UserRound,
} from 'lucide-react'
import { CheckboxField, InputField, PhoneField, SelectField } from '@/components/forms'
import {
  FORM_BUTTON_PRIMARY_CLASS,
  FORM_BUTTON_SECONDARY_CLASS,
  FORM_DIALOG_CONTENT_CLASS,
  FORM_DIALOG_TITLE_CLASS,
  FORM_FIELD_CLASS,
  FORM_SECTION_CLASS,
  FormModalLayout,
  FormSection,
  FormSectionHeading,
} from '@/components/common'
import { FormStepper, type StepperStep } from '@/components/common/FormStepper'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogTitle,
} from '@/components/ui/dialog'
import { useAuthStore } from '@/store'
import { cn } from '@/lib/utils'
import { emptyConducteurForm, type ConducteurFormValues } from '../types'
import { sendEmailOtp, verifyEmailOtp } from '../services'
import type { Vehicule } from '@/pages/client/flotte/vehicles/types'

const OTP_LENGTH = 4
const RESEND_SECONDS = 30
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type Step = 1 | 2

/* -------------------------------------------------------------------------- */
/*  Saisie du code OTP (cases séparées, collage, vérification à la dernière)   */
/* -------------------------------------------------------------------------- */

function OtpInput({
  value,
  onChange,
  label,
  disabled,
  invalid,
}: {
  value: string
  onChange: (value: string) => void
  label: string
  disabled?: boolean
  invalid?: boolean
}) {
  const refs = useRef<Array<HTMLInputElement | null>>([])
  const digits = Array.from({ length: OTP_LENGTH }, (_, index) => value[index] ?? '')

  const focusAt = (index: number) => {
    refs.current[Math.min(Math.max(index, 0), OTP_LENGTH - 1)]?.focus()
  }

  // Après un code refusé (champ vidé), on revient sur la première case.
  useEffect(() => {
    if (invalid && value === '') refs.current[0]?.focus()
  }, [invalid, value])

  const handleChange = (index: number, raw: string) => {
    const incoming = raw.replace(/\D/g, '')
    if (incoming === '') {
      onChange(value.slice(0, index) + value.slice(index + 1))
      return
    }
    const next = (value.slice(0, index) + incoming).slice(0, OTP_LENGTH)
    onChange(next)
    focusAt(index + incoming.length)
  }

  const handleKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace' && !digits[index] && index > 0) {
      event.preventDefault()
      onChange(value.slice(0, index - 1))
      focusAt(index - 1)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      focusAt(index - 1)
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      focusAt(index + 1)
    }
  }

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '')
    if (!pasted) return
    event.preventDefault()
    const next = pasted.slice(0, OTP_LENGTH)
    onChange(next)
    focusAt(next.length)
  }

  return (
    <div role="group" aria-label={label} className="flex items-center gap-2">
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(node) => {
            refs.current[index] = node
          }}
          id={index === 0 ? 'conducteur-field-otp' : undefined}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          aria-label={`${label} ${index + 1}/${OTP_LENGTH}`}
          aria-invalid={invalid || undefined}
          disabled={disabled}
          value={digit}
          onChange={(event) => handleChange(index, event.target.value)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          onPaste={handlePaste}
          onFocus={(event) => event.currentTarget.select()}
          className={cn(
            'border-input bg-background h-12 w-11 rounded-md border text-center font-mono text-lg font-semibold shadow-xs transition-colors outline-none',
            'focus-visible:border-primary focus-visible:ring-primary/30 focus-visible:ring-[3px]',
            'disabled:cursor-not-allowed disabled:opacity-50',
            digit && 'border-primary/60',
            invalid && 'border-destructive focus-visible:border-destructive focus-visible:ring-destructive/30',
          )}
        />
      ))}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  Dialogue                                                                   */
/* -------------------------------------------------------------------------- */

interface ConducteurFormDialogProps {
  open: boolean
  /** Remount the dialog with a new `key` to reset its internal form state. */
  editing?: boolean
  initial?: ConducteurFormValues
  vehicules: Vehicule[]
  loading?: boolean
  onClose: () => void
  onSubmit: (values: ConducteurFormValues) => void
}

export function ConducteurFormDialog({
  open,
  editing = false,
  initial,
  vehicules,
  loading = false,
  onClose,
  onSubmit,
}: ConducteurFormDialogProps) {
  const { t } = useTranslation()
  const raisonSociale = useAuthStore((state) => state.user?.clientDisplay ?? '')
  const [form, setForm] = useState<ConducteurFormValues>(initial ?? emptyConducteurForm)
  const [errors, setErrors] = useState<Record<string, string>>({})
  // Création en deux étapes (général, puis email + OTP). La modification d'un
  // conducteur existant reste sur une seule page, sans vérification.
  const [step, setStep] = useState<Step>(1)
  // Email verification (Option B): the code must be confirmed before a new
  // conducteur is created. Existing conducteurs are edited without this step.
  const [otpCode, setOtpCode] = useState('')
  const [otpSentTo, setOtpSentTo] = useState<string | null>(null)
  const [verifiedEmail, setVerifiedEmail] = useState<string | null>(null)
  const [sendingOtp, setSendingOtp] = useState(false)
  const [verifyingOtp, setVerifyingOtp] = useState(false)
  const [otpError, setOtpError] = useState('')
  const [otpNotice, setOtpNotice] = useState('')
  const [resendCooldown, setResendCooldown] = useState(0)
  const verifyingRef = useRef(false)

  const stepped = !editing
  const currentEmail = (form.email ?? '').trim().toLowerCase()
  const emailFormatOk = EMAIL_PATTERN.test(currentEmail)
  const otpSent = Boolean(currentEmail) && otpSentTo === currentEmail
  const emailVerified = Boolean(currentEmail) && verifiedEmail === currentEmail

  // Le téléphone est l'identifiant de connexion à l'app mobile : obligatoire.
  // PhoneField ne remonte qu'un numéro valide (ou ''), donc « renseigné » = valide.
  const generalValid = Boolean(form.nom?.trim()) && Boolean(form.telephone)
  const canSave = generalValid && (stepped ? emailVerified : !currentEmail || emailFormatOk)

  const showGeneral = !stepped || step === 1
  const showEmail = !stepped || step === 2

  useEffect(() => {
    if (resendCooldown <= 0) return
    const timer = window.setTimeout(
      () => setResendCooldown((seconds) => Math.max(seconds - 1, 0)),
      1000,
    )
    return () => window.clearTimeout(timer)
  }, [resendCooldown])

  if (!open) return null

  const set = (name: keyof ConducteurFormValues, value: unknown) =>
    setForm((prev) => ({ ...prev, [name]: value }))

  const focusField = (id: string) => {
    window.requestAnimationFrame(() => document.getElementById(id)?.focus())
  }

  const goNext = () => {
    if (!generalValid) return
    setStep(2)
    focusField('conducteur-field-email')
  }

  const goBack = () => {
    setStep(1)
    focusField('conducteur-field-nom')
  }

  const handleEmailChange = (value: string) => {
    set('email', value)
    const normalized = value.trim().toLowerCase()
    // Any change invalidates a previous verification and a pending code.
    if (normalized !== verifiedEmail) setVerifiedEmail(null)
    if (normalized !== otpSentTo) {
      setOtpSentTo(null)
      setOtpCode('')
      setOtpError('')
      setOtpNotice('')
      setResendCooldown(0)
    }
    setErrors((previous) => ({ ...previous, email: '' }))
  }

  const handleSendOtp = async () => {
    if (!currentEmail) {
      setOtpError(t('conducteurs.otpEmailRequired'))
      return
    }
    if (!emailFormatOk) {
      setOtpError(t('conducteurs.errorEmail'))
      return
    }
    setSendingOtp(true)
    setOtpError('')
    setOtpNotice('')
    try {
      await sendEmailOtp(currentEmail, raisonSociale)
      setOtpSentTo(currentEmail)
      setOtpCode('')
      setResendCooldown(RESEND_SECONDS)
      setOtpNotice(t('conducteurs.otpSent', { email: currentEmail }))
    } catch (error) {
      setOtpError(
        error instanceof Error ? error.message : t('conducteurs.otpSendError'),
      )
    } finally {
      setSendingOtp(false)
    }
  }

  // Vérification automatique : appelée dès que la dernière case est remplie.
  const verifyOtp = async (rawCode: string) => {
    const code = rawCode.replace(/\D/g, '')
    if (verifyingRef.current || code.length !== OTP_LENGTH) return
    if (!currentEmail || otpSentTo !== currentEmail) {
      setOtpError(t('conducteurs.otpSendFirst'))
      return
    }
    verifyingRef.current = true
    setVerifyingOtp(true)
    setOtpError('')
    setOtpNotice('')
    try {
      const result = await verifyEmailOtp(currentEmail, code)
      if (result.email_verifie) {
        setVerifiedEmail(currentEmail)
        setOtpSentTo(null)
        setOtpCode('')
        setResendCooldown(0)
        setErrors((previous) => ({ ...previous, email: '' }))
      } else {
        setOtpError(t('conducteurs.otpInvalid'))
        setOtpCode('')
      }
    } catch (error) {
      setOtpError(
        error instanceof Error ? error.message : t('conducteurs.otpInvalid'),
      )
      setOtpCode('')
    } finally {
      verifyingRef.current = false
      setVerifyingOtp(false)
    }
  }

  const handleOtpChange = (value: string) => {
    setOtpCode(value)
    setOtpError('')
    if (value.length === OTP_LENGTH) void verifyOtp(value)
  }

  const handleSubmit = () => {
    const next: Record<string, string> = {}
    if (!form.nom?.trim()) next.nom = 'Ce champ est requis'
    if (!form.telephone) next.telephone = 'Ce champ est requis'

    const email = (form.email ?? '').trim()
    if (!editing) {
      // A new conducteur needs a verified address so the account and the
      // future credentials email have a valid recipient.
      if (!email) next.email = t('conducteurs.otpEmailRequired')
      else if (!EMAIL_PATTERN.test(email.toLowerCase())) next.email = t('conducteurs.errorEmail')
      else if (verifiedEmail !== email.toLowerCase()) {
        next.email = t('conducteurs.otpVerifyRequired')
      }
    } else if (email && !EMAIL_PATTERN.test(email.toLowerCase())) {
      next.email = t('conducteurs.errorEmail')
    }

    if (form.telephone && !isValidPhoneNumber(form.telephone)) {
      next.telephone = t('settings.errorPhone')
    }
    setErrors(next)
    if (Object.keys(next).length > 0) return
    onSubmit(form)
  }

  // Action « principale » de l'étape courante, partagée par le bouton et la
  // touche Entrée.
  const handlePrimaryAction = () => {
    if (loading) return
    if (!stepped) {
      if (canSave) handleSubmit()
      return
    }
    if (step === 1) {
      goNext()
      return
    }
    if (emailVerified) {
      if (canSave) handleSubmit()
      return
    }
    if (emailFormatOk && !otpSent && !sendingOtp && resendCooldown === 0) {
      void handleSendOtp()
    }
  }

  // Entrée dans un champ texte : valide l'étape (jamais depuis le sélecteur de
  // véhicule ni les cases OTP).
  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== 'Enter' || event.defaultPrevented) return
    const target = event.target as HTMLElement
    if (target.tagName !== 'INPUT') return
    const { id, type } = target as HTMLInputElement
    if (!id.startsWith('conducteur-field-') || id === 'conducteur-field-otp') return
    if (type === 'checkbox' || id === 'conducteur-field-vehicule') return
    event.preventDefault()
    handlePrimaryAction()
  }

  const footerHint = (() => {
    if (!stepped) {
      return generalValid ? '' : t('conducteurs.hintRequired', 'Le nom et le téléphone sont obligatoires')
    }
    if (step === 1) {
      return generalValid
        ? ''
        : t('conducteurs.stepHintGeneral', 'Renseignez le nom et le téléphone pour continuer')
    }
    return emailVerified
      ? ''
      : t('conducteurs.stepHintEmail', "Vérifiez l'email pour enregistrer")
  })()

  const stepperSteps: StepperStep[] = [
    { id: 'general', label: t('conducteurs.stepGeneral', 'Général'), icon: UserRound },
    { id: 'email', label: t('conducteurs.stepEmail', 'Email'), icon: Mail },
  ]

  const saveButton = (
    <Button
      type="button"
      onClick={handleSubmit}
      disabled={loading || !canSave}
      className={FORM_BUTTON_PRIMARY_CLASS}
    >
      {loading ? (
        <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
      ) : (
        <Save className="size-4" aria-hidden="true" />
      )}
      {loading ? 'Enregistrement…' : 'Enregistrer'}
    </Button>
  )

  const stepTwo = stepped && step === 2
  // En étape Email, le libellé du champ suffit : pas de titre de section.
  const contactTitle = stepTwo ? undefined : (
    <FormSectionHeading icon={Phone}>{t('formModal.sections.contact', 'Contact')}</FormSectionHeading>
  )

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent
        showCloseButton={false}
        onKeyDown={handleKeyDown}
        onOpenAutoFocus={(event) => {
          // Évite que le bouton de fermeture (premier élément focusable)
          // affiche son anneau de focus à l'ouverture.
          event.preventDefault()
          focusField('conducteur-field-nom')
        }}
        className={cn(FORM_DIALOG_CONTENT_CLASS, 'sm:max-w-3xl')}
      >
        {/* Formulaire isolé : sans balise <form>, Chrome regroupe ces champs
            avec la recherche de la page et les remplit automatiquement. */}
        <form
          autoComplete="off"
          data-form-type="other"
          noValidate
          onSubmit={(event) => event.preventDefault()}
          className="flex min-h-0 flex-1 flex-col"
        >
          <FormModalLayout
            className="min-h-0"
            title={
              <DialogTitle className={FORM_DIALOG_TITLE_CLASS}>
                {editing ? 'Modifier le conducteur' : 'Ajouter un conducteur'}
              </DialogTitle>
            }
            hint={
              editing
                ? 'Mettez à jour les informations du conducteur.'
                : step === 1
                  ? 'Renseignez les informations du conducteur.'
                  : t(
                      'conducteurs.stepEmailHint',
                      "Renseignez l'email du conducteur, puis confirmez-le avec le code reçu.",
                    )
            }
            onClose={onClose}
            footer={
              <DialogFooter className="flex-col sm:flex-row sm:items-center sm:justify-between">
                <p aria-live="polite" className="text-xs text-muted-foreground">
                  {footerHint}
                </p>
                <div className="flex flex-col gap-2 sm:ml-auto sm:flex-row">
                  {stepTwo ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={goBack}
                      disabled={loading || verifyingOtp}
                      className={FORM_BUTTON_SECONDARY_CLASS}
                    >
                      <ArrowLeft className="size-4" aria-hidden="true" />
                      {t('conducteurs.stepBack', 'Retour')}
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={onClose}
                      disabled={loading}
                      className={FORM_BUTTON_SECONDARY_CLASS}
                    >
                      <ArrowLeft className="size-4" aria-hidden="true" />
                      Annuler
                    </Button>
                  )}
                  {stepped && step === 1 ? (
                    <Button
                      type="button"
                      onClick={goNext}
                      disabled={!generalValid}
                      className={FORM_BUTTON_PRIMARY_CLASS}
                    >
                      {t('conducteurs.stepNext', 'Suivant')}
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Button>
                  ) : (
                    saveButton
                  )}
                </div>
              </DialogFooter>
            }
          >
            {stepped && (
              <FormStepper
                label={t('conducteurs.stepsLabel', 'Étapes')}
                current={step}
                steps={stepperSteps}
                completedTone="primary"
              />
            )}

            {showGeneral && (
              <FormSection
                title={
                  <FormSectionHeading icon={UserRound}>
                    {t('formModal.sections.identity', 'Identité')}
                  </FormSectionHeading>
                }
                className={FORM_SECTION_CLASS}
                gridClassName="gap-x-6 gap-y-4"
              >
                <InputField
                  id="conducteur-field-nom"
                  name="conducteur-nom"
                  label="Nom"
                  required
                  autoComplete="off"
                  error={errors.nom}
                  icon={UserRound}
                  placeholder="Ex. Niyondiko"
                  value={form.nom}
                  onChange={(event) => set('nom', event.target.value)}
                  className={FORM_FIELD_CLASS}
                />
                <InputField
                  id="conducteur-field-prenom"
                  name="conducteur-prenom"
                  label="Prénom"
                  autoComplete="off"
                  error={errors.prenom}
                  icon={UserRound}
                  placeholder="Ex. Jean"
                  value={form.prenom ?? ''}
                  onChange={(event) => set('prenom', event.target.value)}
                  className={FORM_FIELD_CLASS}
                />
              </FormSection>
            )}

            <FormSection
              title={contactTitle}
              className={FORM_SECTION_CLASS}
              gridClassName="gap-x-6 gap-y-4"
            >
              {showGeneral && (
                <PhoneField
                  id="conducteur-field-telephone"
                  name="conducteur-telephone"
                  label="Téléphone"
                  autoComplete="off"
                  required
                  error={errors.telephone}
                  value={form.telephone ?? ''}
                  onChange={(value) => {
                    set('telephone', value || null)
                    setErrors((previous) => ({ ...previous, telephone: '' }))
                  }}
                />
              )}
              {showGeneral && (
                <InputField
                  id="conducteur-field-numero_permis"
                  name="conducteur-permis"
                  label="Numéro de permis"
                  autoComplete="off"
                  error={errors.numero_permis}
                  icon={IdCard}
                  placeholder="Ex. P-123456"
                  value={form.numero_permis ?? ''}
                  onChange={(event) => set('numero_permis', event.target.value)}
                  className={FORM_FIELD_CLASS}
                />
              )}
              {showEmail && (
                <div className="flex flex-col gap-2 sm:col-span-2 sm:flex-row sm:items-end">
                  <InputField
                    id="conducteur-field-email"
                    name="conducteur-email"
                    label="Email"
                    type="email"
                    autoComplete="off"
                    required={!editing}
                    error={errors.email}
                    placeholder={t('users.placeholders.email')}
                    value={form.email ?? ''}
                    onChange={(event) => handleEmailChange(event.target.value)}
                    wrapperClassName="flex-1"
                    className={FORM_FIELD_CLASS}
                  />
                  <div className="sm:shrink-0">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className={cn(FORM_BUTTON_SECONDARY_CLASS, 'w-full sm:w-auto')}
                      onClick={() => void handleSendOtp()}
                      disabled={sendingOtp || verifyingOtp || !emailFormatOk || resendCooldown > 0}
                    >
                      {sendingOtp ? (
                        <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Send className="size-4" aria-hidden="true" />
                      )}
                      {otpSent
                        ? resendCooldown > 0
                          ? t('conducteurs.otpResendIn', { seconds: resendCooldown })
                          : t('conducteurs.otpResend')
                        : t('conducteurs.otpReceive', "Recevoir l'OTP")}
                    </Button>
                  </div>
                </div>
              )}
              {stepTwo && (
                <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-muted/40 p-4 text-center sm:col-span-2">
                  {emailVerified ? (
                    <p
                      role="status"
                      className="text-primary flex items-center justify-center gap-2 text-center text-sm font-medium"
                    >
                      <BadgeCheck className="size-4" aria-hidden="true" />
                      {t('conducteurs.otpVerified')}
                    </p>
                  ) : (
                    <>
                      <p className="text-muted-foreground text-center text-xs">
                        {t('conducteurs.otpHint')}
                      </p>
                      {otpSent && (
                        <div className="flex flex-wrap items-center justify-center gap-3">
                          <OtpInput
                            value={otpCode}
                            onChange={handleOtpChange}
                            label={t('conducteurs.otpCodeLabel')}
                            disabled={verifyingOtp}
                            invalid={Boolean(otpError)}
                          />
                          {verifyingOtp && (
                            <span
                              role="status"
                              className="text-muted-foreground flex items-center gap-2 text-xs"
                            >
                              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                              {t('conducteurs.otpVerifying', 'Vérification…')}
                            </span>
                          )}
                        </div>
                      )}
                      {otpError && (
                        <p role="alert" className="text-destructive text-center text-xs">
                          {otpError}
                        </p>
                      )}
                      {otpNotice && (
                        <p role="status" className="text-primary text-center text-xs">
                          {otpNotice}
                        </p>
                      )}
                    </>
                  )}
                </div>
              )}
            </FormSection>

            {showGeneral && (
              <FormSection
                title={
                  <FormSectionHeading icon={Car}>
                    Affectation
                  </FormSectionHeading>
                }
                className={FORM_SECTION_CLASS}
                gridClassName="gap-4"
              >
                <SelectField
                  id="conducteur-field-vehicule"
                  label="Véhicule"
                  placeholder="Sélectionner"
                  // icon={Car}
                  value={form.vehicule ?? ''}
                  options={vehicules.map((vehicule) => ({
                    value: vehicule.id,
                    // Only the vehicle name (brand + model), same label as the
                    // conducteurs table; fall back to the plate when unnamed.
                    label:
                      [vehicule.marque, vehicule.modele].filter(Boolean).join(' ') ||
                      vehicule.immatriculation,
                  }))}
                  onValueChange={(value) => set('vehicule', value || null)}
                  wrapperClassName="sm:col-span-2"
                  appendTo="self"
                />
                <CheckboxField
                  id="conducteur-field-est_actif"
                  label="Actif"
                  checked={Boolean(form.est_actif)}
                  onCheckedChange={(checked) => set('est_actif', Boolean(checked))}
                  wrapperClassName="sm:col-span-2"
                />
              </FormSection>
            )}
          </FormModalLayout>
        </form>
      </DialogContent>
    </Dialog>
  )
}
