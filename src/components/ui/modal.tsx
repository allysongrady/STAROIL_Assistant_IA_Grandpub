// Modal dialog (custom, accessible with Escape + overlay close).
import { useEffect, type ComponentProps, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from './button'

interface ModalProps {
  open: boolean
  onClose: () => void
  title?: ReactNode
  description?: string
  className?: string
  /** Extra classes for the body wrapper (merged, so `px-0 pb-0` gives full-bleed content). */
  bodyClassName?: string
  /** When false, the modal grows with its content instead of scrolling. */
  scrollable?: boolean
  children: ReactNode
}

function Modal({
  open,
  onClose,
  title,
  description,
  className,
  bodyClassName,
  scrollable = true,
  children,
}: ModalProps) {
  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  if (!open) return null

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={typeof title === 'string' ? title : undefined}
    >
      <div
        className="bg-foreground/40 absolute inset-0 backdrop-blur-sm"
        onClick={onClose}
      />
      <div
        data-slot="modal"
        className={cn(
          'bg-card relative flex w-full max-w-lg flex-col gap-4 overflow-hidden rounded-xl border shadow-xl',
          scrollable && 'max-h-[90vh]',
          className,
        )}
      >
        {(title || description) && (
          <div className="flex items-start justify-between gap-4 border-b px-6 py-4">
            <div className="space-y-1">
              {title && <h2 className="text-lg font-semibold">{title}</h2>}
              {description && (
                <p className="text-muted-foreground text-sm">{description}</p>
              )}
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              aria-label="Fermer"
            >
              <X className="size-4" />
            </Button>
          </div>
        )}
        <div className={cn('px-6 pb-6', scrollable && 'overflow-y-auto', bodyClassName)}>{children}</div>
      </div>
    </div>,
    document.body,
  )
}

function ModalFooter({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn('mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end', className)}
      {...props}
    />
  )
}

export { Modal, ModalFooter }
