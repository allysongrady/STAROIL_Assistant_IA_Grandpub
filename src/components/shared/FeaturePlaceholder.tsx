// Structural placeholder for a feature whose business screens are not built yet.
//
// It only marks the feature as "reserved" in the routing/navigation tree: the
// shared layout, the guards and the navigation entries stay functional while
// the real page is developed feature by feature.
import { useTranslation } from 'react-i18next'
import { Construction } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

interface FeaturePlaceholderProps {
  /** i18n key of the feature title shown on the card. */
  titleKey: string
}

export function FeaturePlaceholder({ titleKey }: FeaturePlaceholderProps) {
  const { t } = useTranslation()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t(titleKey)}</h1>
        <p className="text-muted-foreground text-sm">{t('feature.placeholderSubtitle')}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Construction className="size-5" aria-hidden="true" />
            {t('feature.placeholderTitle')}
          </CardTitle>
          <CardDescription>{t('feature.placeholderDescription')}</CardDescription>
        </CardHeader>
        <CardContent />
      </Card>
    </div>
  )
}
