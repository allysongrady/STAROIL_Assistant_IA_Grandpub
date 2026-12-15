// Route-level error boundary: any render or lazy-chunk failure below it
// shows a recoverable fallback instead of unmounting the app to white.
// Remounts (clears the error) on every navigation.
import { Component, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { CircleAlert, House, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ROUTE_PATHS } from '@/routes/routes'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
}

class RouteErrorBoundaryInner extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: unknown) {
    console.error('Route error boundary caught:', error)
  }

  render() {
    if (!this.state.hasError) return this.props.children
    return <RouteErrorFallback />
  }
}

function RouteErrorFallback() {
  const { t } = useTranslation()
  return (
    <div className="bg-background flex min-h-[60vh] items-center justify-center px-4 py-16">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 text-center shadow-sm sm:p-8">
        <span className="bg-destructive/10 text-destructive mx-auto flex size-11 items-center justify-center rounded-full">
          <CircleAlert className="size-5" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-xl font-bold tracking-tight">{t('common.error')}</h1>
        <p className="text-muted-foreground mt-2 text-sm leading-6">{t('common.loadError')}</p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Button type="button" onClick={() => window.location.reload()} className="min-h-11">
            <RotateCcw className="size-4" aria-hidden="true" />
            {t('common.retry')}
          </Button>
          <Button type="button" variant="outline" asChild className="min-h-11">
            <Link to={ROUTE_PATHS.home}>
              <House className="size-4" aria-hidden="true" />
              {t('notFound.cta')}
            </Link>
          </Button>
        </div>
      </div>
    </div>
  )
}

export function RouteErrorBoundary({ children }: ErrorBoundaryProps) {
  const { pathname } = useLocation()
  return <RouteErrorBoundaryInner key={pathname}>{children}</RouteErrorBoundaryInner>
}
