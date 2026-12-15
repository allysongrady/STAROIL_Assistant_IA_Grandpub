// Feuille basse mobile de la fiche station, bâtie sur le Dialog Radix : focus
// piégé, fermeture par Échap et par clic sur le voile, titre annoncé.
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { useTranslation } from 'react-i18next'
import type { Station } from '@/types'
import { StationDetail } from './StationDetail'

export function StationDetailSheet({
  station,
  distance,
  open,
  onClose,
}: {
  station: Station | null
  distance: number | null
  open: boolean
  onClose: () => void
}) {
  const { t } = useTranslation()

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 bg-foreground/40 fixed inset-0 z-50 backdrop-blur-sm" />
        <DialogPrimitive.Content className="bg-card border-border data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom fixed inset-x-0 bottom-0 z-50 max-h-[88dvh] overflow-y-auto rounded-t-2xl border-t pt-2 pb-6 shadow-2xl lg:hidden">
          <DialogPrimitive.Title className="sr-only">
            {station ? station.name : t('stations.cardDetails')}
          </DialogPrimitive.Title>
          <DialogPrimitive.Description className="sr-only">
            {t('stations.detailSheetLabel')}
          </DialogPrimitive.Description>

          <div
            aria-hidden="true"
            className="bg-muted-foreground/40 mx-auto mb-2 h-1.5 w-12 rounded-full"
          />

          <div className="px-3">
            {station && (
              <StationDetail
                station={station}
                distance={distance}
                onBack={onClose}
              />
            )}
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
