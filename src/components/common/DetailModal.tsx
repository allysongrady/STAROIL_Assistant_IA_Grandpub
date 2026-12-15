// Shell réutilisable pour les détails ouverts en modale depuis « Voir ».
//
// Reprend l'habillage des autres dialogues (titre + sous-titre, corps
// défilant) et centralise les états loading / erreur / vide afin que chaque
// liste n'ait pas à les réimplémenter.
import type { ReactNode } from 'react'
import { RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from './EmptyState'
import { cn } from '@/lib/utils'

interface DetailModalProps {
  open: boolean
  onClose: () => void
  title?: ReactNode
  subtitle?: ReactNode
  /** Truthy to render the error state (Error instance or message string). */
  error?: unknown
  errorTitle?: string
  onRetry?: () => void
  loading?: boolean
  loadingRows?: number
  emptyTitle?: string
  children: ReactNode
  className?: string
  contentClassName?: string
}

export function DetailModal({
  open,
  onClose,
  title,
  subtitle,
  error,
  errorTitle,
  onRetry,
  loading = false,
  loadingRows = 4,
  emptyTitle,
  children,
  className,
  contentClassName,
}: DetailModalProps) {
  const showError = Boolean(error) && !loading

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent
        className={cn(
          'max-h-[90dvh] w-[calc(100%-2rem)] gap-0 overflow-hidden p-0 sm:max-w-2xl',
          className,
        )}
      >
        <DialogHeader className="border-b border-border px-5 py-4 text-left">
          {title != null && <DialogTitle>{title}</DialogTitle>}
          {subtitle != null && <DialogDescription>{subtitle}</DialogDescription>}
        </DialogHeader>

        <div className={cn('min-h-0 flex-1 overflow-y-auto px-5 py-4', contentClassName)}>
          {loading ? (
            <div className="space-y-3" role="status">
              {Array.from({ length: loadingRows }, (_, index) => (
                <Skeleton key={index} className="h-12 w-full rounded-xl" />
              ))}
              <span className="sr-only">Chargement…</span>
            </div>
          ) : showError ? (
            <EmptyState
              title={errorTitle ?? 'Impossible de charger les détails'}
              action={
                onRetry ? (
                  <Button variant="outline" onClick={onRetry}>
                    <RotateCcw className="size-4" aria-hidden="true" />
                    Réessayer
                  </Button>
                ) : undefined
              }
            />
          ) : emptyTitle && !children ? (
            <EmptyState title={emptyTitle} />
          ) : (
            children
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
