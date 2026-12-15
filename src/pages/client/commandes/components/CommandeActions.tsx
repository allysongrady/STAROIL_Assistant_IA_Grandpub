import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ConfirmDialog } from '@/components/common'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import { cn } from '@/lib/utils'
import { COMMANDE_ACTION_META } from '../constants'
import { useCommandeAction } from '../hooks'
import type { Commande, CommandeActionCode } from '../types'
import { commandeReferenceLabel } from '../utils'
import { CommandeFormDialog } from './CommandeFormDialog'

interface CommandeActionsProps {
  commande: Commande
  size?: 'sm' | 'default'
  className?: string
  /** Appelé après une suppression réussie (pour quitter la page détail). */
  onDeleted?: () => void
}

/**
 * Affiche EXCLUSIVEMENT les actions autorisées par le Back via
 * `commande.actions_possibles`. Aucune logique de statut n'est codée ici.
 */
export function CommandeActions({
  commande,
  size = 'sm',
  className,
  onDeleted,
}: CommandeActionsProps) {
  const { t } = useTranslation()
  const reference = commandeReferenceLabel(commande.reference) ?? '—'
  const { success, error: toastError } = useToast()
  const actionMutation = useCommandeAction()
  const [confirmAction, setConfirmAction] = useState<CommandeActionCode | null>(null)
  const [editOpen, setEditOpen] = useState(false)

  const actions = commande.actions_possibles ?? []
  const pending = actionMutation.isPending

  const run = (action: CommandeActionCode) => {
    const meta = COMMANDE_ACTION_META[action]
    actionMutation.mutate(
      { id: commande.id, action },
      {
        onSuccess: () => {
          if (meta?.successKey) success(t(meta.successKey))
          setConfirmAction(null)
          if (action === 'SUPPRIMER') onDeleted?.()
        },
        onError: (mutationError) => {
          const fallback = t('commandesClient.actions.error.generic')
          toastError(mutationError instanceof Error ? mutationError.message : fallback)
        },
      },
    )
  }

  const handleClick = (action: CommandeActionCode) => {
    if (action === 'MODIFIER') {
      setEditOpen(true)
      return
    }
    if (COMMANDE_ACTION_META[action]?.confirm) {
      setConfirmAction(action)
      return
    }
    run(action)
  }

  if (actions.length === 0) return null

  const confirmMeta = confirmAction ? COMMANDE_ACTION_META[confirmAction] : null

  return (
    <div className={cn('flex flex-wrap items-center gap-2', className)}>
      {actions.map((action) => {
        const meta = COMMANDE_ACTION_META[action]
        if (!meta) return null
        const Icon = meta.icon
        return (
          <Button
            key={action}
            type="button"
            variant={meta.variant}
            size={size}
            disabled={pending}
            onClick={(event) => {
              event.stopPropagation()
              handleClick(action)
            }}
          >
            <Icon className="size-4" aria-hidden="true" />
            {t(meta.labelKey)}
          </Button>
        )
      })}

      <ConfirmDialog
        open={confirmAction !== null}
        title={confirmMeta?.confirmTitleKey ? t(confirmMeta.confirmTitleKey) : ''}
        description={
          confirmMeta?.confirmDescriptionKey
            ? t(confirmMeta.confirmDescriptionKey, { reference })
            : undefined
        }
        confirmLabel={confirmMeta ? t(confirmMeta.labelKey) : undefined}
        destructive={confirmMeta?.destructive ?? false}
        loading={pending}
        onConfirm={() => {
          if (confirmAction) run(confirmAction)
        }}
        onClose={() => {
          if (!pending) setConfirmAction(null)
        }}
      />

      <CommandeFormDialog
        open={editOpen}
        commande={commande}
        onClose={() => setEditOpen(false)}
      />
    </div>
  )
}
