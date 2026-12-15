import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ClipboardList, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogTitle,
} from '@/components/ui/dialog'
import { InputField, PrimeSelectField } from '@/components/forms'
import { FormModalLayout, FormSection } from '@/components/common'
import { sortByLabel } from '@/utils'
import type { ModePaiement, StatutCommande, TypeCommande } from '../services'
import type { ClientRef, CommandeFormValues } from '../types'

const emptyForm: CommandeFormValues = {
  client: '',
  type_commande: 0,
  montant_total: null,
  mode_paiement: null,
  statut_commande: 0,
  reference_paiement: null,
  date_commande: null,
}

interface CommandeFormDialogProps {
  open: boolean
  editing?: boolean
  initial?: CommandeFormValues
  loading?: boolean
  clients: ClientRef[]
  types: TypeCommande[]
  statuts: StatutCommande[]
  modes: ModePaiement[]
  onClose: () => void
  onSubmit: (values: CommandeFormValues) => void
}

export function CommandeFormDialog({
  open,
  editing = false,
  initial,
  loading = false,
  clients,
  types,
  statuts,
  modes,
  onClose,
  onSubmit,
}: CommandeFormDialogProps) {
  const { t } = useTranslation()
  const [form, setForm] = useState<CommandeFormValues>(initial ?? emptyForm)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const set = (name: keyof CommandeFormValues, value: unknown) =>
    setForm((prev) => ({ ...prev, [name]: value }))

  const handleSubmit = () => {
    const next: Record<string, string> = {}
    if (!form.client) next.client = t('common.required')
    if (!form.statut_commande) next.statut_commande = t('common.required')
    const typeCarte = types.find((type) =>
      type.code.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase() === 'CARTE',
    ) ?? types[0]
    if (!typeCarte) next.type_commande = t('common.required')
    setErrors(next)
    if (Object.keys(next).length > 0) return
    onSubmit({ ...form, type_commande: typeCarte!.id })
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent showCloseButton={false} className="gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-3xl">
        <FormModalLayout
          aside={{
            icon: ClipboardList,
            title: t('formModal.commande.title'),
            description: t('formModal.commande.description'),
          }}
          title={
            <DialogTitle className="text-lg font-semibold tracking-tight">
              {editing ? t('commandes.edit') : t('commandes.newTitle')}
            </DialogTitle>
          }
          hint={editing ? t('commandes.dialogEditDesc') : t('commandes.dialogNewDesc')}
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
          <FormSection title={t('formModal.sections.details')}>
            <PrimeSelectField
              id="commande-field-client"
              label={t('commandes.fields.client')}
              required
              placeholder={t('commandes.selectClient')}
              error={errors.client}
              value={form.client}
              options={sortByLabel(clients, (c) => c.raison_sociale).map((c) => ({ value: c.id, label: c.raison_sociale }))}
              onValueChange={(value) => set('client', value)}
              appendTo="self"
            />
            <PrimeSelectField
              id="commande-field-statut"
              label={t('commandes.fields.statutCommande')}
              required
              placeholder={t('commandes.selectStatut')}
              error={errors.statut_commande}
              value={form.statut_commande ? String(form.statut_commande) : ''}
              options={statuts.map((x) => ({ value: String(x.id), label: x.description?.trim() || x.code }))}
              onValueChange={(value) => set('statut_commande', Number(value))}
              appendTo="self"
            />
            <PrimeSelectField
              id="commande-field-mode"
              label={t('commandes.fields.modePaiement')}
              placeholder={t('commandes.selectMode')}
              value={form.mode_paiement ? String(form.mode_paiement) : ''}
              options={sortByLabel(modes, (m) => m.description?.trim() || m.code).map((m) => ({ value: String(m.id), label: m.description?.trim() || m.code }))}
              onValueChange={(value) => set('mode_paiement', value === '' ? null : Number(value))}
              appendTo="self"
            />
            <InputField
              id="commande-field-montant"
              label={t('commandes.fields.montantTotal')}
              type="number"
              value={form.montant_total ?? ''}
              onChange={(e) => set('montant_total', e.target.value === '' ? null : e.target.value)}
            />
            <InputField
              id="commande-field-reference"
              label={t('commandes.fields.referencePaiement')}
              value={form.reference_paiement ?? ''}
              onChange={(e) => set('reference_paiement', e.target.value)}
            />
          </FormSection>
          <FormSection title={t('formModal.sections.period')}>
            <InputField
              id="commande-field-date"
              label={t('commandes.fields.dateCommande')}
              type="datetime-local"
              value={form.date_commande?.slice(0, 16) ?? ''}
              onChange={(e) => set('date_commande', e.target.value)}
            />
          </FormSection>
        </FormModalLayout>
      </DialogContent>
    </Dialog>
  )
}
