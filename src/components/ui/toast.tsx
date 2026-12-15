// Toast notifications: rendered from the UI store, with a useToast helper.
import { createPortal } from 'react-dom'
import { CheckCircle2, CircleAlert, Info, X } from 'lucide-react'
import { useUiStore } from '@/store'
import { cn } from '@/lib/utils'

function useToast() {
  const pushToast = useUiStore((state) => state.pushToast)

  const success = (title: string, description?: string) =>
    pushToast({ title, description, variant: 'success' })
  const error = (title: string, description?: string) =>
    pushToast({ title, description, variant: 'destructive' })
  const info = (title: string, description?: string) =>
    pushToast({ title, description, variant: 'default' })

  return { toast: { success, error, info }, success, error, info }
}

function Toaster() {
  const toasts = useUiStore((state) => state.toasts)
  const dismiss = useUiStore((state) => state.dismissToast)

  return createPortal(
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-full max-w-sm flex-col gap-2"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          data-slot="toast"
          role="status"
          className={cn(
            'bg-card pointer-events-auto flex items-start gap-3 rounded-lg border p-4 shadow-lg',
            toast.variant === 'destructive' && 'border-destructive/30',
            toast.variant === 'success' && 'border-primary/30',
          )}
        >
          {toast.variant === 'success' && (
            <CheckCircle2 className="text-primary mt-0.5 size-5 shrink-0" />
          )}
          {toast.variant === 'destructive' && (
            <CircleAlert className="text-destructive mt-0.5 size-5 shrink-0" />
          )}
          {toast.variant === 'default' && (
            <Info className="mt-0.5 size-5 shrink-0" />
          )}
          <div className="flex-1 space-y-1">
            <p className="text-sm font-semibold">{toast.title}</p>
            {toast.description && (
              <p className="text-muted-foreground text-sm">{toast.description}</p>
            )}
          </div>
          <button
            type="button"
            aria-label="Fermer"
            onClick={() => dismiss(toast.id)}
            className="text-muted-foreground hover:text-foreground rounded p-0.5"
          >
            <X className="size-4" />
          </button>
        </div>
      ))}
    </div>,
    document.body,
  )
}

export { Toaster, useToast }
