import { useState } from 'react'
import { CalendarDays, Link2, Save } from 'lucide-react'
import { CheckboxField, PrimeDatePickerField, SelectField } from '@/components/forms'
import {
  FORM_BUTTON_PRIMARY_CLASS,
  FORM_BUTTON_SECONDARY_CLASS,
  FORM_DIALOG_CONTENT_CLASS,
  FORM_DIALOG_TITLE_CLASS,
  FORM_SECTION_CLASS,
  FormModalLayout,
  FormSection,
} from '@/components/common'
import { cn } from '@/lib/utils'
import { sortByLabel } from '@/utils'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  emptyAffectationForm,
  type AffectationFormValues,
  type ConducteurRef,
  type VehiculeRef,
} from '../types'

interface AffectationFormDialogProps {
  open: boolean
  /** Remount the dialog with a new `key` to reset its internal form state. */
  editing?: boolean
  conducteurLocked?: boolean
  initial?: AffectationFormValues
  loading?: boolean
  conducteurs: ConducteurRef[]
  vehicules: VehiculeRef[]
  onClose: () => void
  onSubmit: (values: AffectationFormValues) => void
}

export function AffectationFormDialog({
  open,
  editing = false,
  conducteurLocked = false,
  initial,
  loading = false,
  conducteurs,
  vehicules,
  onClose,
  onSubmit,
}: AffectationFormDialogProps) {
  const [form, setForm] = useState<AffectationFormValues>(initial ?? emptyAffectationForm)
  const [errors, setErrors] = useState<Record<string, string>>({})

  if (!open) return null

  const set = (name: keyof AffectationFormValues, value: unknown) =>
    setForm((prev) => ({ ...prev, [name]: value }))

  const handleSubmit = () => {
    const next: Record<string, string> = {}
    if (!form.conducteur) next.conducteur = 'Ce champ est requis'
    if (!form.vehicule) next.vehicule = 'Ce champ est requis'
    if (form.date_debut && form.date_fin && form.date_fin < form.date_debut) {
      next.date_fin = 'La date de fin doit être postérieure à la date de début'
    }
    setErrors(next)
    if (Object.keys(next).length > 0) return
    onSubmit(form)
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent
        showCloseButton={false}
        className={cn(FORM_DIALOG_CONTENT_CLASS, 'sm:max-w-3xl')}
      >
        <FormModalLayout
          title={
            <DialogTitle className={FORM_DIALOG_TITLE_CLASS}>
              {editing ? "Modifier l'affectation" : 'Nouvelle affectation'}
            </DialogTitle>
          }
          hint="Rattachez un conducteur à un véhicule sur une période donnée."
          onClose={onClose}
          footer={
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                disabled={loading}
                className={FORM_BUTTON_SECONDARY_CLASS}
              >
                Annuler
              </Button>
              <Button
                type="button"
                onClick={() => void handleSubmit()}
                disabled={loading}
                className={FORM_BUTTON_PRIMARY_CLASS}
              >
                <Save className="size-4" aria-hidden="true" />
                {loading ? 'Enregistrement…' : 'Enregistrer'}
              </Button>
            </DialogFooter>
          }
        >
          <FormSection title="Détails" icon={Link2} className={FORM_SECTION_CLASS}>
            <SelectField
              id="affectation-field-conducteur"
              label="Conducteur"
              required
              error={errors.conducteur}
              // icon={Link2}
              placeholder="Sélectionner"
              value={form.conducteur}
              disabled={conducteurLocked}
              options={sortByLabel(conducteurs, (conducteur) => conducteur.label).map((conducteur) => ({
                value: conducteur.id,
                label: conducteur.label,
              }))}
              onValueChange={(value) => set('conducteur', value)}
              appendTo="self"
            />
            <SelectField
              id="affectation-field-vehicule"
              label="Véhicule"
              required
              error={errors.vehicule}
              // icon={Link2}
              placeholder="Sélectionner"
              value={form.vehicule}
              options={sortByLabel(vehicules, (vehicule) => vehicule.label).map((vehicule) => ({ value: vehicule.id, label: vehicule.label }))}
              onValueChange={(value) => set('vehicule', value)}
              appendTo="self"
            />
            <CheckboxField
              id="affectation-field-est_principal"
              label="Affectation principale"
              checked={Boolean(form.est_principal)}
              onCheckedChange={(checked) => set('est_principal', Boolean(checked))}
              wrapperClassName="sm:col-span-2"
            />
          </FormSection>
          <FormSection title="Période" icon={CalendarDays} className={FORM_SECTION_CLASS}>
            <PrimeDatePickerField
              id="affectation-field-date_debut"
              label="Date de début"
              error={errors.date_debut}
              value={form.date_debut}
              onValueChange={(value) => set('date_debut', value)}
            />
            <PrimeDatePickerField
              id="affectation-field-date_fin"
              label="Date de fin"
              error={errors.date_fin}
              value={form.date_fin}
              onValueChange={(value) => set('date_fin', value)}
            />
          </FormSection>
        </FormModalLayout>
      </DialogContent>
    </Dialog>
  )
}
