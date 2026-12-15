// Shared card shell of the authentication screens (login, register, OTP,
// password reset…). All of them render inside the split AuthLayout, on the
// plain theme-aware right panel, so a single theme-token based card keeps
// light/dark modes consistent.
import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface AuthCardProps {
  icon: LucideIcon
  title: string
  description?: string
  children: ReactNode
  /** Bottom strip (links such as "no account yet?"), separated by a border. */
  footer?: ReactNode
  className?: string
}

export function AuthCard({
  icon: Icon,
  title,
  description,
  children,
  footer,
  className,
}: AuthCardProps) {
  return (
    <Card
      className={cn(
        'w-full gap-0 overflow-hidden border-border/70 bg-card/95 py-0 shadow-[0_28px_60px_-32px_rgba(45,17,71,0.45)] backdrop-blur-xl',
        className,
      )}
    >
      <CardHeader className="gap-3 px-6 pt-6 sm:px-7">
          <CardTitle className="text-xl tracking-tight sm:text-2xl flex gap-3">
            <span className="bg-brand/10 text-brand flex size-8 items-center justify-center rounded-md">
              <Icon className="size-4" aria-hidden="true" />
            </span>
             {title}

          </CardTitle>
        {description && (
          <CardDescription className="text-sm leading-relaxed">
            {description}
          </CardDescription>
        )}
      </CardHeader>

      <CardContent className="px-6 pt-6 sm:px-7">{children}</CardContent>

      {footer && (
        <CardFooter className="mt-6 flex-col gap-2 border-t border-border/70 px-6 py-5 sm:px-7">
          {footer}
        </CardFooter>
      )}
    </Card>
  )
}
