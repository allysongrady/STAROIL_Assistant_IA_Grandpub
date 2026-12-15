import { useRef, useState } from 'react'
import { Download, FileSpreadsheet, FileText, Loader2 } from 'lucide-react'
import { cx, useClickOutside } from './utils'

export interface ExportColumn<T> {
  label: string
  value: (row: T) => string | number | null | undefined
  visible?: boolean
}

export type ExportFormat = 'xlsx' | 'pdf'

interface ExportRowsOptions<T> {
  rows: readonly T[]
  columns: ExportColumn<T>[]
  filename: string
  format: ExportFormat
}

function sanitizeSheetName(name: string) {
  return name.replace(/[\\/?*\[\]:]/g, ' ').slice(0, 31) || 'Export'
}

function columnValue<T>(row: T, column: ExportColumn<T>) {
  const value = column.value(row)
  return value == null ? '' : String(value)
}

/** Export effectif des lignes, utilisable depuis `onExport` ou par le bouton intégré. */
export async function exportRowsToFile<T>({
  rows,
  columns,
  filename,
  format,
}: ExportRowsOptions<T>): Promise<void> {
  if (format === 'xlsx') {
    const ExcelJS = (await import('exceljs')).default
    const workbook = new ExcelJS.Workbook()
    const sheet = workbook.addWorksheet(sanitizeSheetName(filename))
    const header = sheet.addRow(columns.map((column) => column.label))
    header.font = { bold: true }
    rows.forEach((row) => sheet.addRow(columns.map((column) => columnValue(row, column))))

    sheet.columns.forEach((column) => {
      const values = [column.header as string | undefined, ...(column.values ?? []).slice(1)].filter(
        (value): value is string | number => value != null,
      )
      column.width = Math.min(48, Math.max(12, ...values.map((value) => String(value).length + 2)))
    })

    const buffer = await workbook.xlsx.writeBuffer()
    const blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `${filename}.xlsx`
    link.click()
    URL.revokeObjectURL(link.href)
    return
  }

  const { jsPDF } = await import('jspdf')
  const pdf = new jsPDF({ orientation: 'landscape' })
  const pageWidth = pdf.internal.pageSize.getWidth()
  const pageHeight = pdf.internal.pageSize.getHeight()
  const margin = 10
  const tableWidth = pageWidth - margin * 2
  const widths = columns.map(() => tableWidth / columns.length)
  let y = margin

  const drawRow = (cells: string[], bold = false) => {
    pdf.setFont('helvetica', bold ? 'bold' : 'normal')
    pdf.setFontSize(8)
    const wrapped = cells.map((cell, index) =>
      pdf.splitTextToSize(String(cell ?? ''), Math.max(10, widths[index] - 2)),
    )
    const height = Math.max(7, ...wrapped.map((lines) => lines.length * 3.8 + 2))

    if (y + height > pageHeight - margin) {
      pdf.addPage()
      y = margin
      if (!bold) drawRow(columns.map((column) => column.label), true)
    }

    let x = margin
    wrapped.forEach((lines, index) => {
      pdf.rect(x, y, widths[index], height)
      pdf.text(lines, x + 1.2, y + 3.8)
      x += widths[index]
    })
    y += height
  }

  drawRow(columns.map((column) => column.label), true)
  rows.forEach((row) => drawRow(columns.map((column) => columnValue(row, column))))
  pdf.save(`${filename}.pdf`)
}

interface ExporterProps<T> {
  rows: readonly T[]
  columns: ExportColumn<T>[]
  filename: string
  label?: string
  className?: string
}

/** Bouton Download unique, avec choix Excel / PDF. */
export function Exporter<T>({
  rows,
  columns,
  filename,
  label = 'Exporter',
  className,
}: ExporterProps<T>) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState<ExportFormat | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  useClickOutside(ref, () => setOpen(false))

  const visible = columns.filter((column) => column.visible !== false)
  const disabled = busy !== null || visible.length === 0 || rows.length === 0

  const run = async (format: ExportFormat) => {
    if (disabled) return
    setBusy(format)
    try {
      await exportRowsToFile({ rows, columns: visible, filename, format })
    } finally {
      setBusy(null)
      setOpen(false)
    }
  }

  const menuItem =
    'flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-gray-700 transition-colors hover:bg-gray-50 disabled:pointer-events-none disabled:opacity-40 dark:text-foreground dark:hover:bg-accent'

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((current) => !current)}
        className={cx(
          'inline-flex h-8 items-center gap-1.5 rounded-lg bg-red-600 px-3 text-sm font-medium text-white shadow-sm transition-colors hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-300 disabled:pointer-events-none disabled:opacity-40',
          className,
        )}
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
        {label}
      </button>

      {open && (
        <div className="absolute right-0 top-full z-30 mt-1.5 w-48 rounded-lg border border-gray-200 bg-white p-1 shadow-lg dark:border-border dark:bg-card">
          <button
            type="button"
            className={menuItem}
            onClick={() => void run('xlsx')}
          >
            <FileSpreadsheet className="h-4 w-4 text-gray-500" />
            Excel (.xlsx)
          </button>
          <button
            type="button"
            className={menuItem}
            onClick={() => void run('pdf')}
          >
            <FileText className="h-4 w-4 text-gray-500" />
            PDF
          </button>
        </div>
      )}
    </div>
  )
}
