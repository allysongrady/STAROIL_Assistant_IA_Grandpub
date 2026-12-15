// Status badge component rendering translated labels from shared config.
import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import { TRANSACTION_STATUS_VARIANTS } from './badge-config'

export function StatusBadge({ status }: { status: string }) {
  const { t } = useTranslation()
  const config = TRANSACTION_STATUS_VARIANTS[status] ?? {
    variant: 'secondary' as const,
    labelKey: status,
  }
  return <Badge variant={config.variant}>{t(config.labelKey)}</Badge>
}
