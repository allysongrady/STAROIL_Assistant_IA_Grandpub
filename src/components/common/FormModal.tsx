// Shared, simple form-modal layout used by the app's form dialogs.
import type { ReactNode } from 'react'
import { X, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/ui/modal'

export interface FormModalAsideContent {
  icon: LucideIcon
  title: ReactNode
  description: ReactNode
}

/* -------------------------------------------------------------------------- */
/*  Habillage commun des formulaires                                          */
/* -------------------------------------------------------------------------- */

/** Coquille de la boîte de dialogue (Radix `DialogContent` / `Modal`). */
export const FORM_DIALOG_CONTENT_CLASS =
  'form-dialog flex max-h-[92dvh] w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden rounded-lg border border-border bg-card p-0 text-card-foreground shadow-lg'

/** Titre principal d'une boîte de dialogue de formulaire. */
export const FORM_DIALOG_TITLE_CLASS =
  'text-xl font-semibold tracking-tight text-foreground'

/** Champ texte, aligné sur les autres contrôles du formulaire. */
export const FORM_FIELD_CLASS =
  'h-11 rounded-md border-input bg-background text-foreground shadow-xs placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50'

/** Bouton secondaire (Annuler, Retour, Précédent). */
export const FORM_BUTTON_SECONDARY_CLASS =
  'h-11 cursor-pointer rounded-md border-border bg-background px-4 text-foreground shadow-none hover:bg-accent hover:text-accent-foreground'

/** Bouton principal (Suivant, Enregistrer). */
export const FORM_BUTTON_PRIMARY_CLASS =
  'h-11 cursor-pointer rounded-md bg-primary px-5 text-primary-foreground shadow-none hover:bg-primary/90 focus-visible:ring-ring/50'

/** Carte de regroupement de champs. */
export const FORM_SECTION_CLASS =
  'rounded-lg border border-border bg-card p-5 sm:p-6'

/** Titre de section : petite tuile lavande + libellé. */
export function FormSectionHeading({
  icon: Icon,
  children,
}: {
  icon: LucideIcon
  children: ReactNode
}) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="flex size-7 items-center justify-center rounded-md bg-primary/10 text-primary">
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <span className="text-sm font-semibold tracking-tight text-foreground">{children}</span>
    </span>
  )
}

interface FormModalContentProps {
  title: ReactNode
  hint?: ReactNode
  onClose?: () => void
  footer?: ReactNode
  children: ReactNode
  /** Optional hooks so a dialog can fine-tune its own rhythm without
   *  changing the defaults shared by every other form. */
  className?: string
  headerClassName?: string
  bodyClassName?: string
  footerClassName?: string
}

/** Right side: title row, hint, fields, separated footer. */
export function FormModalContent({
  title,
  hint,
  onClose,
  footer,
  children,
  className,
  headerClassName,
  bodyClassName,
  footerClassName,
}: FormModalContentProps) {
  return (
    <div className={cn('form-dialog flex min-h-0 min-w-0 flex-1 flex-col', className)}>
      <div
        className={cn(
          'flex shrink-0 items-start justify-between gap-4 border-b border-border bg-card px-6 py-5 sm:px-8',
          headerClassName,
        )}
      >
        <div className="min-w-0 space-y-1">
          {typeof title === 'string' ? (
            <h2 className="text-xl font-semibold tracking-tight text-foreground">{title}</h2>
          ) : (
            title
          )}
          {hint ? <div className="text-sm text-muted-foreground">{hint}</div> : null}
        </div>
        {onClose ? (
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Fermer"
            className="shrink-0"
          >
            <X className="size-4" aria-hidden="true" />
          </Button>
        ) : null}
      </div>
      <div
        className={cn(
          'min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain bg-card px-6 py-6 sm:px-8 sm:py-7',
          bodyClassName,
        )}
      >
        {children}
      </div>
      {footer ? (
        <div
          className={cn(
            'shrink-0 border-t border-border bg-card px-6 py-4 sm:px-8',
            footerClassName,
          )}
        >
          {footer}
        </div>
      ) : null}
    </div>
  )
}

interface FormModalLayoutProps extends FormModalContentProps {
  aside?: FormModalAsideContent
}

/** Simple content layout usable inside `Modal` or `DialogContent`. */
export function FormModalLayout({
  title,
  hint,
  onClose,
  footer,
  children,
  className,
  headerClassName,
  bodyClassName,
  footerClassName,
}: FormModalLayoutProps) {
  return (
    <FormModalContent
      title={title}
      hint={hint}
      onClose={onClose}
      footer={footer}
      className={className}
      headerClassName={headerClassName}
      bodyClassName={bodyClassName}
      footerClassName={footerClassName}
    >
      {children}
    </FormModalContent>
  )
}

interface FormModalProps extends FormModalLayoutProps {
  open: boolean
  onClose: () => void
  className?: string
}

/** Convenience wrapper over the custom `Modal`. */
export function FormModal({
  open,
  onClose,
  aside,
  title,
  hint,
  footer,
  children,
  className,
  headerClassName,
  bodyClassName,
  footerClassName,
}: FormModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      bodyClassName="flex min-h-0 flex-1 flex-col overflow-hidden px-0 pb-0"
      className={cn('form-dialog rounded-lg border-border bg-card text-card-foreground shadow-lg sm:max-w-3xl', className)}
    >
      <FormModalLayout
        aside={aside}
        title={title}
        hint={hint}
        onClose={onClose}
        footer={footer}
        headerClassName={headerClassName}
        bodyClassName={bodyClassName}
        footerClassName={footerClassName}
      >
        {children}
      </FormModalLayout>
    </Modal>
  )
}

interface FormSectionProps {
  title?: ReactNode
  icon?: LucideIcon
  hint?: ReactNode
  children: ReactNode
  className?: string
  headerClassName?: string
  gridClassName?: string
}

/** Logical field grouping: label + two-column grid (one on mobile). */
export function FormSection({
  title,
  icon,
  hint,
  children,
  className,
  headerClassName,
  gridClassName,
}: FormSectionProps) {
  return (
    <section className={cn('space-y-3', className)}>
      {title || hint ? (
        <div className={cn('space-y-0.5', headerClassName)}>
          {title ? (
            icon ? (
              <h3>
                <FormSectionHeading icon={icon}>{title}</FormSectionHeading>
              </h3>
            ) : (
              <h3 className="text-sm font-semibold tracking-tight">{title}</h3>
            )
          ) : null}
          {hint ? <p className="text-muted-foreground text-xs">{hint}</p> : null}
        </div>
      ) : null}
      <div className={cn('grid grid-cols-1 gap-4 sm:grid-cols-2', gridClassName)}>
        {children}
      </div>
    </section>
  )
}
