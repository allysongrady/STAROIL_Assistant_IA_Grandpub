import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ListChecks, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogTitle,
} from '@/components/ui/dialog'
import { InputField, PrimeSelectField, TextareaField } from '@/components/forms'
import { FormModalLayout } from '@/components/common'
import type { StatutCommande } from '../services'
import type { TraitementCommandeFormValues } from '../types'

interface TraitementCommandeFormDialogProps {
  open: boolean
  editing?: boolean
  commandeId: string
  initial?: TraitementCommandeFormValues
  loading?: boolean
  statuts: StatutCommande[]
  onClose: () => void
  onSubmit: (values: TraitementCommandeFormValues) => void
}

export function TraitementCommandeFormDialog({
  open,
  editing = false,
  commandeId,
  initial,
  loading = false,
  statuts,
  onClose,
  onSubmit,
}: TraitementCommandeFormDialogProps) {
  const { t } = useTranslation()
  const emptyForm: TraitementCommandeFormValues = {
    commande: commandeId,
    user: '',
    statut: 0,
    commentaire: null,
    date_traitement: null,
  }
  const [form, setForm] = useState<TraitementCommandeFormValues>(initial ?? { ...emptyForm, commande: commandeId })
  const [errors, setErrors] = useState<Record<string, string>>({})

  const set = (name: keyof TraitementCommandeFormValues, value: unknown) =>
    setForm((prev) => ({ ...prev, [name]: value }))

  const handleSubmit = () => {
    const next: Record<string, string> = {}
    if (!form.statut) next.statut = t('common.required')
    setErrors(next)
    if (Object.keys(next).length > 0) return
    onSubmit({ ...form, commande: commandeId })
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent showCloseButton={false} className="gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-3xl">
        <FormModalLayout
          aside={{
            icon: ListChecks,
            title: t('formModal.traitement.title'),
            description: t('formModal.traitement.description'),
          }}
          title={
            <DialogTitle className="text-lg font-semibold tracking-tight">
              {editing ? t('commandes.traitementEdit') : t('commandes.traitementNew')}
            </DialogTitle>
          }
          hint={
            editing
              ? t('commandes.dialogTraitementEditDesc')
              : t('commandes.dialogTraitementNewDesc')
          }
          onClose={onClose}
          footer={
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose} disabled={loading} className="cursor-pointer">
                {t('common.cancel')}
              </Button>
              <Button type="button" onClick={() => void handleSubmit()} disabled={loading} className="cursor-pointer">
                <Save className="size-4" aria-hidden="true" />
                {loading ? t('commandes.saving') : t('common.save')}
              </Button>
            </DialogFooter>
          }
        >
          <div className="grid grid-cols-1 gap-4">
            <PrimeSelectField
              id="traitement-field-statut"
              label={t('commandes.fields.traitementStatut')}
              required
              placeholder={t('commandes.selectStatut')}
              error={errors.statut}
              value={form.statut ? String(form.statut) : ''}
              options={statuts.map((s) => ({ value: String(s.id), label: s.code }))}
              onValueChange={(value) => set('statut', Number(value))}
            />
            <InputField
              id="traitement-field-date"
              label={t('commandes.fields.traitementDate')}
              type="datetime-local"
              value={form.date_traitement?.slice(0, 16) ?? ''}
              onChange={(e) => set('date_traitement', e.target.value)}
            />
            <TextareaField
              id="traitement-field-commentaire"
              label={t('commandes.fields.traitementCommentaire')}
              value={form.commentaire ?? ''}
              onChange={(e) => set('commentaire', e.target.value)}
            />
          </div>
        </FormModalLayout>
      </DialogContent>
    </Dialog>
  )
}
