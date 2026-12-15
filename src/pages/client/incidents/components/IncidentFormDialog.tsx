// Déclaration d'un incident dans une modale, comme les autres créations
// de l'espace client. Le formulaire garde toute sa logique (validation,
// révélation progressive, pièce jointe) dans `IncidentForm`.
import { useTranslation } from 'react-i18next'
import { Modal } from '@/components/ui/modal'
import { IncidentForm } from './IncidentForm'

interface IncidentFormDialogProps {
  open: boolean
  onClose: () => void
  /** Rafraîchit la liste après une création réussie. */
  onCreated?: () => void
}

export function IncidentFormDialog({
  open,
  onClose,
  onCreated,
}: IncidentFormDialogProps) {
  const { t } = useTranslation()

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('incidents.new')}
      description={t('incidents.subtitle')}
      className="max-w-3xl"
    >
      {/* Remonté à chaque ouverture : le formulaire repart toujours vide. */}
      <IncidentForm key={open ? 'open' : 'closed'} onClose={onClose} onCreated={onCreated} />
    </Modal>
  )
}
