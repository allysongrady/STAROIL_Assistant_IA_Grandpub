import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'
import { TableHead } from '@/components/ui/table'

interface SortableHeaderProps {
  label: string
  field: string
  sort?: string
  onSortChange: (value: string | undefined) => void
  className?: string
}

export function SortableHeader({ label, field, sort, onSortChange, className }: SortableHeaderProps) {
  const active = sort === field || sort === `-${field}`
  const ascending = sort === field
  return (
    <TableHead className={className}>
      <button
        type="button"
        className="inline-flex items-center gap-1"
        onClick={() => onSortChange(ascending ? `-${field}` : active ? undefined : field)}
      >
        {label}
        {active ? ascending ? <ArrowUp className="size-3.5" /> : <ArrowDown className="size-3.5" /> : <ArrowUpDown className="size-3.5 opacity-50" />}
      </button>
    </TableHead>
  )
}
