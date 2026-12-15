// Summary stat card for dashboards.
import type { ReactNode } from 'react'
import { Card, CardContent } from '@/components/ui/card'

interface StatCardProps {
  icon: ReactNode
  label: string
  value: string
  hint?: string
}

export function StatCard({ icon, label, value, hint }: StatCardProps) {
  return (
    <Card>
      <CardContent className="gap-1 p-4 sm:p-5">
        <div className="flex items-center justify-between">
          <span className="bg-brand/10 text-brand flex size-10 items-center justify-center rounded-lg">
            {icon}
          </span>
        </div>
        <p className="text-muted-foreground mt-3 text-xs font-medium uppercase tracking-wide">
          {label}
        </p>
        <p className="mt-1 truncate text-xl font-bold">{value}</p>
        {hint && <p className="text-muted-foreground mt-1 text-xs">{hint}</p>}
      </CardContent>
    </Card>
  )
}
