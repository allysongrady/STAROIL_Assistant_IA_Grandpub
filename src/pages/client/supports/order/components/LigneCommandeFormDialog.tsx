import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ListTree, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogTitle,
} from '@/components/ui/dialog'
import { InputField, PrimeSelectField, TextareaField } from '@/components/forms'
import { FormModalLayout } from '@/components/common'
import type { LigneCommandeFormValues, SupportRef } from '../types'

interface LigneCommandeFormDialogProps {
  open: boolean
  editing?: boolean
  commandeId: string
  initial?: LigneCommandeFormValues
  loading?: boolean
  supports: SupportRef[]
  onClose: () => void
  onSubmit: (values: LigneCommandeFormValues) => void
}

export function LigneCommandeFormDialog({
  open,
  editing = false,
  commandeId,
  initial,
  loading = false,
  supports,
  onClose,
  onSubmit,
}: LigneCommandeFormDialogProps) {
  const { t } = useTranslation()
  const emptyForm: LigneCommandeFormValues = {
    commande: commandeId,
    support: '',
    montant: null,
    volume: null,
    description: null,
  }
  const [form, setForm] = useState<LigneCommandeFormValues>(initial ?? { ...emptyForm, commande: commandeId })
  const [errors, setErrors] = useState<Record<string, string>>({})

  const set = (name: keyof LigneCommandeFormValues, value: unknown) =>
    setForm((prev) => ({ ...prev, [name]: value }))

  const handleSubmit = () => {
    const next: Record<string, string> = {}
    if (!form.support) next.support = t('common.required')
    setErrors(next)
    if (Object.keys(next).length > 0) return
    onSubmit({ ...form, commande: commandeId })
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent showCloseButton={false} className="gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-3xl">
        <FormModalLayout
          aside={{
            icon: ListTree,
            title: t('formModal.ligne.title'),
            description: t('formModal.ligne.description'),
          }}
          title={
            <DialogTitle className="text-lg font-semibold tracking-tight">
              {editing ? t('commandes.ligneEdit') : t('commandes.ligneNew')}
            </DialogTitle>
          }
          hint={editing ? t('commandes.dialogLigneEditDesc') : t('commandes.dialogLigneNewDesc')}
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
              id="ligne-field-support"
              label={t('commandes.fields.support')}
              required
              placeholder={t('commandes.selectSupport')}
              error={errors.support}
              value={form.support}
              options={supports.map((s) => ({ value: s.id, label: s.numero_unique }))}
              onValueChange={(value) => set('support', value)}
            />
            <InputField
              id="ligne-field-montant"
              label={t('commandes.fields.ligneMontant')}
              type="number"
              value={form.montant ?? ''}
              onChange={(e) => set('montant', e.target.value === '' ? null : e.target.value)}
            />
            <InputField
              id="ligne-field-volume"
              label={t('commandes.fields.ligneVolume')}
              type="number"
              value={form.volume ?? ''}
              onChange={(e) => set('volume', e.target.value === '' ? null : e.target.value)}
            />
            <TextareaField
              id="ligne-field-description"
              label={t('commandes.fields.ligneDescription')}
              value={form.description ?? ''}
              onChange={(e) => set('description', e.target.value)}
            />
          </div>
        </FormModalLayout>
      </DialogContent>
    </Dialog>
  )
}
