// 404 page.
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { Home } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ROUTE_PATHS } from '@/routes/routes'

export function NotFoundPage() {
  const { t } = useTranslation()

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center gap-6 px-4 text-center">
      <p className="bg-brand/10 text-brand flex size-20 items-center justify-center rounded-full text-4xl font-bold">
        404
      </p>
      <div className="space-y-2">
        <h1 className="text-2xl font-bold">{t('notFound.title')}</h1>
        <p className="text-muted-foreground">{t('notFound.description')}</p>
      </div>
      <Button asChild>
        <Link to={ROUTE_PATHS.home}>
          <Home className="size-4" aria-hidden="true" />
          {t('notFound.cta')}
        </Link>
      </Button>
    </div>
  )
}
