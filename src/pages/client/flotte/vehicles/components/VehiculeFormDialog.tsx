import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, ArrowRight, Car, Fuel, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  FORM_BUTTON_PRIMARY_CLASS,
  FORM_BUTTON_SECONDARY_CLASS,
  FORM_DIALOG_CONTENT_CLASS,
  FORM_DIALOG_TITLE_CLASS,
  FORM_FIELD_CLASS,
  FormModalLayout,
  FormStepper,
  type StepperStep,
} from '@/components/common'
import { cn } from '@/lib/utils'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogTitle,
} from '@/components/ui/dialog'
import { emptyVehiculeForm } from '../types'
import type { ProfilConsommation, TypeCarburant, VehiculeFormValues } from '../types'
import { VehiculeFormFields } from './VehiculeFormFields'

const YEAR_ERROR = 'L’année de fabrication doit contenir exactement 4 chiffres'

interface VehiculeFormDialogProps {
  open: boolean
  /** Remount the dialog with a new `key` to reset its internal form state. */
  editing?: boolean
  initial?: VehiculeFormValues
  loading?: boolean
  typesCarburant: TypeCarburant[]
  profils: ProfilConsommation[]
  /** Affiche les champs réservés aux comptes entreprise. */
  showProfil?: boolean
  onClose: () => void
  onSubmit: (values: VehiculeFormValues) => void
}

export function VehiculeFormDialog({
  open,
  editing = false,
  initial,
  loading = false,
  typesCarburant,
  profils,
  showProfil = false,
  onClose,
  onSubmit,
}: VehiculeFormDialogProps) {
  const [form, setForm] = useState<VehiculeFormValues>(initial ?? emptyVehiculeForm)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [step, setStep] = useState(0)
  const [yearInput, setYearInput] = useState(
    initial?.annee_fabrication == null ? '' : String(initial.annee_fabrication),
  )
  const { t } = useTranslation()

  if (!open) return null

  const set = (name: keyof VehiculeFormValues, value: unknown) =>
    setForm((prev) => ({ ...prev, [name]: value }))

  const handleYearChange = (value: string) => {
    setYearInput(value)
    set('annee_fabrication', value === '' ? null : Number(value))
    if (value === '' || /^\d{4}$/.test(value)) {
      setErrors((previous) => ({ ...previous, annee_fabrication: '' }))
    }
  }

  const handleSubmit = () => {
    const next: Record<string, string> = {}
    if (!form.immatriculation?.trim()) next.immatriculation = 'Ce champ est requis'
    if (form.type_carburant == null) next.type_carburant = 'Ce champ est requis'
    if (yearInput !== '' && !/^\d{4}$/.test(yearInput)) next.annee_fabrication = YEAR_ERROR
    setErrors(next)
    if (Object.keys(next).length > 0) return
    onSubmit(form)
  }

  const handleNext = () => {
    const next: Record<string, string> = {}
    if (!form.immatriculation?.trim()) next.immatriculation = 'Ce champ est requis'
    if (yearInput !== '' && !/^\d{4}$/.test(yearInput)) next.annee_fabrication = YEAR_ERROR
    setErrors(next)
    if (Object.keys(next).length > 0) return
    setStep(1)
  }

  const stepperSteps: StepperStep[] = [
    { id: 'identification', label: 'Identification', icon: Car },
    { id: 'fuel-tracking', label: 'Carburant & suivi', icon: Fuel },
  ]

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent
        showCloseButton={false}
        className={cn(FORM_DIALOG_CONTENT_CLASS, 'sm:max-w-3xl')}
      >
        <FormModalLayout
          className="min-h-0"
          title={
            <DialogTitle className={FORM_DIALOG_TITLE_CLASS}>
              {editing ? 'Modifier le véhicule' : 'Ajouter un véhicule'}
            </DialogTitle>
          }
          hint={
            editing
              ? 'Mettez à jour les informations du véhicule.'
              : 'Renseignez les informations du nouveau véhicule.'
          }
          onClose={onClose}
          footer={
            <DialogFooter className="flex-col sm:flex-row sm:items-center sm:justify-end">
              {step === 1 && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setStep(0)}
                  disabled={loading}
                  className={FORM_BUTTON_SECONDARY_CLASS}
                >
                  <ArrowLeft className="size-4" aria-hidden="true" />
                  Précédent
                </Button>
              )}
              {step === 0 ? (
                <Button
                  type="button"
                  onClick={() => void handleNext()}
                  disabled={loading}
                  className={FORM_BUTTON_PRIMARY_CLASS}
                >
                  Suivant
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={() => void handleSubmit()}
                  disabled={loading}
                  className={FORM_BUTTON_PRIMARY_CLASS}
                >
                  <Save className="size-4" aria-hidden="true" />
                  {loading ? 'Enregistrement…' : 'Enregistrer'}
                </Button>
              )}
            </DialogFooter>
          }
        >
          <FormStepper
            steps={stepperSteps}
            current={step + 1}
            label={t('vehicules.stepsLabel', 'Étapes')}
            completedTone="primary"
          />
          <VehiculeFormFields
            form={form}
            errors={errors}
            onChange={set}
            typesCarburant={typesCarburant}
            profils={profils}
            showProfil={showProfil}
            step={step === 1 ? 1 : 0}
            fieldClassName={FORM_FIELD_CLASS}
            yearInput={yearInput}
            onYearChange={handleYearChange}
          />
        </FormModalLayout>
      </DialogContent>
    </Dialog>
  )
}