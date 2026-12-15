import { Button } from '@/components/ui/button'

interface DataPaginationProps {
  page: number
  pageSize: number
  total: number
  onChange: (page: number) => void
  onPageSizeChange: (pageSize: number) => void
}

export function DataPagination({ page, pageSize, total, onChange, onPageSizeChange }: DataPaginationProps) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span className="text-muted-foreground">{total === 0 ? '0' : `${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, total)}`} / {total}</span>
      <div className="flex items-center gap-2">
        <select aria-label="Éléments par page" value={pageSize} onChange={(event) => onPageSizeChange(Number(event.target.value))} className="h-8 rounded-md border bg-background px-2">
          {[10, 20, 50].map((size) => <option key={size} value={size}>{size}</option>)}
        </select>
        <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>Précédent</Button>
        <span>{page} / {pages}</span>
        <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => onChange(page + 1)}>Suivant</Button>
      </div>
    </div>
  )
}
