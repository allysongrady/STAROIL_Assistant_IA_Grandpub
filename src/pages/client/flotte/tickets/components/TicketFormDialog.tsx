import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Receipt, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  FORM_BUTTON_PRIMARY_CLASS,
  FORM_BUTTON_SECONDARY_CLASS,
  FORM_DIALOG_CONTENT_CLASS,
  FORM_DIALOG_TITLE_CLASS,
  FORM_FIELD_CLASS,
  FORM_SECTION_CLASS,
  FormModalLayout,
  FormSection,
} from '@/components/common'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogTitle,
} from '@/components/ui/dialog'
import { InputField } from '@/components/forms'
import { cn } from '@/lib/utils'
import { emptyTicketForm } from '../types'
import type { TicketFormValues } from '../types'
import type { Vehicule } from '../../vehicles/types'

interface TicketFormDialogProps {
  open: boolean
  editing?: boolean
  initial?: TicketFormValues
  loading?: boolean
  vehicules: Vehicule[]
  onClose: () => void
  onSubmit: (values: TicketFormValues) => void
}

export function TicketFormDialog({
  open,
  editing = false,
  initial,
  loading = false,
  onClose,
  onSubmit,
}: TicketFormDialogProps) {
  const [form, setForm] = useState<TicketFormValues>(initial ?? emptyTicketForm)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const { t } = useTranslation()

  if (!open) return null

  const set = (name: keyof TicketFormValues, value: unknown) =>
    setForm((prev) => ({ ...prev, [name]: value }))

  const handleSubmit = () => {
    const next: Record<string, string> = {}
    if (!form.reference?.trim()) next.reference = 'Ce champ est requis'
    setErrors(next)
    if (Object.keys(next).length > 0) return
    onSubmit(form)
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent showCloseButton={false} className={cn(FORM_DIALOG_CONTENT_CLASS, 'sm:max-w-xl')}>
        <FormModalLayout
          title={
            <DialogTitle className={FORM_DIALOG_TITLE_CLASS}>
              {editing ? 'Modifier le ticket' : 'Ajouter un ticket'}
            </DialogTitle>
          }
          hint={
            editing
              ? 'Mettez à jour les informations du ticket.'
              : 'Renseignez les informations du nouveau ticket.'
          }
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
          <FormSection title={t('formModal.sections.details')} icon={Receipt} className={FORM_SECTION_CLASS}>
            <InputField
              id="ticket-field-reference"
              label="Référence"
              required
              error={errors.reference}
              icon={Receipt}
              placeholder="Ex. TICKET-001"
              value={form.reference}
              onChange={(e) => set('reference', e.target.value)}
              wrapperClassName="sm:col-span-2"
              className={FORM_FIELD_CLASS}
            />
          </FormSection>
        </FormModalLayout>
      </DialogContent>
    </Dialog>
  )
}
