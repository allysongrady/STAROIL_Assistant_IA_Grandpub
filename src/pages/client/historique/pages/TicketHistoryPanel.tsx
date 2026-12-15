// Onglet « Tickets » de l'historique particulier : entrées d'historique de
// ticket (GET /clients/historique/), détail, modification de la note (PATCH)
// et suppression (DELETE) avec confirmation.
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Eye, Pencil, ReceiptText, Trash2 } from 'lucide-react'
import { ReusableTable, type ReusableTableColumn } from '@/components/shared'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ModalFooter } from '@/components/ui/modal'
import { useToast } from '@/components/ui/toast'
import { ConfirmDialog, FormModal } from '@/components/common'
import {
  useDeleteTicketHistoryEntry,
  usePatchTicketHistoryEntry,
  useTicketHistoryList,
} from '../hooks'
import type { TicketHistoryEntry } from '@/services/historique'
import { formatAmountWithCurrency } from '@/utils'

function formatMoney(value?: number | null): string {
  if (value === null || value === undefined) return '—'
  return formatAmountWithCurrency(Number(value), 'BIF')
}

function formatDate(value?: string | null): string {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

const columns: ReusableTableColumn<TicketHistoryEntry>[] = [
  {
    key: 'ticketRef',
    header: 'ticketHistory.colTicket',
    render: (entry) => (
      <span className="font-mono text-xs font-semibold tracking-[0.08em] text-foreground/80">
        {entry.ticketRef || '—'}
      </span>
    ),
  },
  {
    key: 'action',
    header: 'ticketHistory.colAction',
    render: (entry) => (
      <Badge variant="secondary" className="rounded-sm">
        {entry.actionLabel || entry.action || '—'}
      </Badge>
    ),
  },
  {
    key: 'amount',
    header: 'ticketHistory.colAmount',
    className: 'hidden tabular-nums md:table-cell',
    render: (entry) => formatMoney(entry.amount),
  },
  {
    key: 'date',
    header: 'ticketHistory.colDate',
    className: 'tabular-nums',
    render: (entry) => <span className="whitespace-nowrap text-xs">{formatDate(entry.date)}</span>,
  },
]

export function TicketHistoryPanel() {
  const { t } = useTranslation()
  const { toast } = useToast()
  const [search, setSearch] = useState('')
  const [detail, setDetail] = useState<TicketHistoryEntry | null>(null)
  const [comment, setComment] = useState('')
  const [confirmDelete, setConfirmDelete] = useState<TicketHistoryEntry | null>(null)

  const { data: entries = [], isLoading, isError, refetch } = useTicketHistoryList()
  const patchMutation = usePatchTicketHistoryEntry(detail?.id ?? '')
  const deleteMutation = useDeleteTicketHistoryEntry()

  const openDetail = (entry: TicketHistoryEntry) => {
    setDetail(entry)
    setComment(entry.comment ?? '')
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (q === '') return entries
    return entries.filter((entry) =>
      [entry.ticketRef, entry.action, entry.actionLabel ?? '', entry.station ?? '', entry.comment ?? ''].some(
        (v) => v.toLowerCase().includes(q),
      ),
    )
  }, [entries, search])

  const handleSaveComment = () => {
    if (!detail) return
    patchMutation.mutate(
      { commentaire: comment },
      {
        onSuccess: (updated) => {
          setDetail(updated)
          toast.success(t('ticketHistory.updated'))
        },
        onError: () => toast.error(t('ticketHistory.updateError')),
      },
    )
  }

  const handleDelete = () => {
    if (!confirmDelete) return
    deleteMutation.mutate(confirmDelete.id, {
      onSuccess: () => {
        toast.success(t('ticketHistory.deleted'))
        if (detail?.id === confirmDelete.id) setDetail(null)
        setConfirmDelete(null)
      },
      onError: () => toast.error(t('ticketHistory.deleteError')),
    })
  }

  return (
    <div className="space-y-4">
      <ReusableTable
        columns={columns.map((column) => ({
          ...column,
          header: t(String(column.header), String(column.header)),
        }))}
        data={filtered}
        rowKey="id"
        searchable
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder={t('common.search')}
        selectable={false}
        loading={isLoading}
        error={isError ? true : undefined}
        errorTitle={t('common.loadError')}
        onRetry={() => void refetch()}
        emptyMessage={entries.length === 0 ? 'Aucun ticket pour le moment. Vos tickets apparaîtront ici.' : 'Aucun ticket ne correspond à votre recherche. Essayez de modifier vos filtres.'}
        exportFilename={t('ticketHistory.tabTickets', 'Tickets')}
        exportRows={filtered}
        exportColumns={[
          { label: t('ticketHistory.colTicket'), value: (entry) => entry.ticketRef || '—' },
          { label: t('ticketHistory.colAction'), value: (entry) => entry.actionLabel || entry.action || '—' },
          { label: t('ticketHistory.colAmount'), value: (entry) => formatMoney(entry.amount) },
          { label: t('ticketHistory.colDate'), value: (entry) => formatDate(entry.date) },
        ]}
        onRowClick={openDetail}
        rowActions={[
          {
            label: t('common.details'),
            icon: Eye,
            onClick: (entry) => openDetail(entry),
          },
          {
            label: t('common.delete'),
            icon: Trash2,
            destructive: true,
            onClick: (entry) => setConfirmDelete(entry),
          },
        ]}
      />

      <FormModal
        open={detail !== null}
        onClose={() => setDetail(null)}
        aside={{
          icon: ReceiptText,
          title: t('formModal.ticketHistory.title'),
          description: t('formModal.ticketHistory.description'),
        }}
        title={detail ? `${t('ticketHistory.detailTitle')} · ${detail.ticketRef}` : ''}
        footer={
          <ModalFooter className="mt-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => detail && setConfirmDelete(detail)}
            >
              <Trash2 className="size-4" aria-hidden="true" />
              {t('common.delete')}
            </Button>
            <Button
              type="button"
              onClick={handleSaveComment}
              disabled={patchMutation.isPending}
            >
              <Pencil className="size-4" aria-hidden="true" />
              {t('common.save')}
            </Button>
          </ModalFooter>
        }
      >
        {detail && (
          <div className="space-y-4">
            <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground text-xs font-medium uppercase">{t('ticketHistory.colAction')}</dt>
                <dd className="mt-1 font-medium">{detail.actionLabel || detail.action || '—'}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-xs font-medium uppercase">{t('ticketHistory.colDate')}</dt>
                <dd className="mt-1 tabular-nums">{formatDate(detail.date)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-xs font-medium uppercase">{t('ticketHistory.colAmount')}</dt>
                <dd className="mt-1 tabular-nums">{formatMoney(detail.amount)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-xs font-medium uppercase">{t('stations.colStation')}</dt>
                <dd className="mt-1">{detail.station || '—'}</dd>
              </div>
            </dl>
            <div>
              <label htmlFor="ticket-history-comment" className="text-muted-foreground text-xs font-medium uppercase">
                {t('ticketHistory.editComment')}
              </label>
              <Input
                id="ticket-history-comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="mt-1.5 min-h-11"
              />
            </div>
          </div>
        )}
      </FormModal>

      <ConfirmDialog
        open={confirmDelete !== null}
        title={t('ticketHistory.deleteConfirm')}
        description={confirmDelete?.ticketRef}
        onConfirm={handleDelete}
        onClose={() => setConfirmDelete(null)}
        loading={deleteMutation.isPending}
      />
    </div>
  )
}
