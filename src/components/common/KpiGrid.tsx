import type { ReactNode } from 'react'

export function KpiGrid({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4 ${className}`}>{children}</div>
}
