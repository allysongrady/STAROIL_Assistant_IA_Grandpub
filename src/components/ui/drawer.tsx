// Drawer (slide-in panel from the right edge), based on the Modal overlay.
import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from './button'

interface DrawerProps {
  open: boolean
  onClose: () => void
  title?: string
  className?: string
  children: ReactNode
}

function Drawer({ open, onClose, title, className, children }: DrawerProps) {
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
    <div className="fixed inset-0 z-50">
      <div
        className="bg-foreground/40 absolute inset-0 backdrop-blur-sm"
        onClick={onClose}
      />
      <div
        data-slot="drawer"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn(
          'bg-card absolute inset-y-0 right-0 flex w-full max-w-md flex-col shadow-xl',
          'animate-in slide-in-from-right',
          className,
        )}
      >
        <div className="flex items-center justify-between gap-4 border-b px-6 py-4">
          {title && <h2 className="text-lg font-semibold">{title}</h2>}
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Fermer">
            <X className="size-4" />
          </Button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-4">{children}</div>
      </div>
    </div>,
    document.body,
  )
}

export { Drawer }
