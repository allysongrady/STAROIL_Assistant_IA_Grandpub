import { useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { CheckCircle2, FileText, Paperclip, Plus, Trash2, UploadCloud } from 'lucide-react'
import { EmptyState, PageHeader, StatusBadge } from '@/components/common'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Modal } from '@/components/ui/modal'
import { Select } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { listMyTransactions } from '@/services/transactions'
import type { MyTransaction } from '@/services/transactions'
import { useCreateCustomerClaim, useCustomerClaims } from '@/services/queries'
import { getReclamationsErrorMessage } from '@/services/reclamations'
import { formatDateTime, formatMontantXOF } from '@/utils'
import { useAuthStore } from '@/store'

const transactionQueryKey = ['client-moi', 'transactions'] as const
const ALLOWED_FILE_TYPES = ['application/pdf']

function transactionLabel(transaction: MyTransaction) {
  const date = formatDateTime(transaction.date_transaction ?? transaction.created_at)
  const amount = transaction.montant_total === null ? Number.NaN : Number(transaction.montant_total)
  const formattedAmount = Number.isFinite(amount) ? formatMontantXOF(amount) : '—'
  return `${date} · ${formattedAmount}`
}

function isAllowedFile(file: File) {
  return (
    file.type.startsWith('image/') ||
    ALLOWED_FILE_TYPES.includes(file.type) ||
    file.name.toLowerCase().endsWith('.pdf')
  )
}

export function CustomerClaimsPage() {
  const { t } = useTranslation()
  const clientId = useAuthStore((state) => state.user?.clientId)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [transactionId, setTransactionId] = useState('')
  const [description, setDescription] = useState('')
  const [attachments, setAttachments] = useState<File[]>([])
  const [isDragging, setIsDragging] = useState(false)
  const [fileError, setFileError] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [successReference, setSuccessReference] = useState<string | null>(null)

  const {
    data: transactions = [],
    isLoading: transactionsLoading,
    isError: transactionsError,
  } = useQuery({ queryKey: transactionQueryKey, queryFn: listMyTransactions })
  const {
    data: claims = [],
    isLoading: claimsLoading,
    isError: claimsError,
    error: claimsLoadError,
    refetch: refetchClaims,
  } = useCustomerClaims()
  const createMutation = useCreateCustomerClaim()

  const addFiles = (files: FileList | File[]) => {
    const selectedFiles = Array.from(files)
    const validFiles = selectedFiles.filter(isAllowedFile)
    const hasInvalidFiles = selectedFiles.length !== validFiles.length
    if (hasInvalidFiles) {
      setFileError(t('claims.attachmentTypeError'))
    } else {
      setFileError('')
    }
    if (validFiles.length > 0) {
      setAttachments((current) =>
        validFiles.reduce(
          (next, file) =>
            next.some((existing) => existing.name === file.name && existing.size === file.size)
              ? next
              : [...next, file],
          current,
        ),
      )
    }
  }

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) addFiles(event.target.files)
    event.target.value = ''
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setIsDragging(false)
    addFiles(event.dataTransfer.files)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!description.trim()) return

    setSubmitError('')
    setSuccessReference(null)
    try {
      const result = await createMutation.mutateAsync({
        client_id: clientId ?? '',
        description: description.trim(),
        ...(transactionId ? { transaction_id: transactionId } : {}),
        ...(attachments.length > 0 ? { pieces_jointes: attachments } : {}),
      })
      setSuccessReference(result?.reference?.trim() || '')
      setTransactionId('')
      setDescription('')
      setAttachments([])
      setFileError('')
      setFormOpen(false)
    } catch (error) {
      setSubmitError(getReclamationsErrorMessage(error))
    }
  }

  return (
    <div className="space-y-4 p-3">
      <PageHeader
        title={t('clientNav.particulier.reclamations')}
        subtitle={t('claims.subtitle')}
        actions={
          <Button
            onClick={() => {
              setSuccessReference(null)
              setFormOpen(true)
            }}
          >
            <Plus className="size-4" aria-hidden="true" />
            {t('claims.new')}
          </Button>
        }
      />

      {successReference !== null && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-lg border border-primary/30 bg-primary/5 p-4 text-sm"
        >
          <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
          <p>
            {t('claims.submitSuccess')}
            {successReference
              ? ` — ${t('claims.referenceLabel', { reference: successReference })}`
              : ` — ${t('claims.referenceUnavailable')}`}
          </p>
        </div>
      )}

      <Card className="gap-0 overflow-hidden py-0">
        <CardHeader className="px-4 py-4">
          <CardTitle className="text-base">{t('claims.myClaims')}</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {claimsLoading ? (
            <div className="space-y-3 p-4" aria-label={t('common.loading')}>
              {Array.from({ length: 5 }, (_, index) => (
                <Skeleton key={index} className="h-12 w-full rounded-xl" />
              ))}
            </div>
          ) : claimsError ? (
            <EmptyState
              title={getReclamationsErrorMessage(claimsLoadError)}
              action={
                <Button variant="outline" onClick={() => void refetchClaims()}>
                  {t('common.retry')}
                </Button>
              }
            />
          ) : claims.length === 0 ? (
            <EmptyState title={t('claims.noClaims')} />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('claims.reference')}</TableHead>
                  <TableHead>{t('claims.descriptionLabel')}</TableHead>
                  <TableHead>{t('common.status')}</TableHead>
                  <TableHead>{t('claims.openedAt')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {claims.map((claim) => (
                  <TableRow key={claim.id}>
                    <TableCell className="font-mono text-xs font-semibold">
                      {claim.reference || '—'}
                    </TableCell>
                    <TableCell className="max-w-md whitespace-normal">
                      {claim.description || claim.object || '—'}
                    </TableCell>
                    <TableCell>
                      {claim.status ? (
                        <StatusBadge status={claim.status} />
                      ) : (
                        '—'
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs tabular-nums">
                      {claim.date ? formatDateTime(claim.date) : '—'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={t('claims.formTitle')}
        description={t('claims.formSubtitle')}
        className="max-w-2xl"
      >
        <form className="space-y-6" onSubmit={handleSubmit} noValidate>
          <div className="space-y-2">
            <Label htmlFor="claim-transaction">{t('claims.transactionConcerned')}</Label>
            <Select
              id="claim-transaction"
              value={transactionId}
              onChange={(event) => {
                setTransactionId(event.target.value)
                setSubmitError('')
              }}
              disabled={transactionsLoading}
              aria-describedby={transactionsError ? 'claim-transaction-error' : undefined}
              className="w-full"
            >
              <option value="">
                {transactionsLoading ? t('claims.transactionsLoading') : t('claims.noTransaction')}
              </option>
              {transactions.map((transaction) => (
                <option key={transaction.id} value={transaction.id}>
                  {transactionLabel(transaction)}
                </option>
              ))}
            </Select>
            {transactionsError && (
              <p id="claim-transaction-error" className="text-destructive text-sm" role="alert">
                {t('claims.transactionsLoadError')}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="claim-description">{t('claims.descriptionLabel')}</Label>
            <Textarea
              id="claim-description"
              value={description}
              onChange={(event) => {
                setDescription(event.target.value)
                setSubmitError('')
              }}
              placeholder={t('claims.descriptionPlaceholder')}
              rows={6}
              required
              aria-invalid={!description.trim()}
              aria-describedby={!description.trim() ? 'claim-description-error' : undefined}
            />
            {!description.trim() && (
              <p id="claim-description-error" className="text-muted-foreground text-sm">
                {t('claims.requiredDescription')}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="claim-files">{t('claims.attachmentsLabel')}</Label>
            <input
              ref={fileInputRef}
              id="claim-files"
              type="file"
              accept="image/*,.pdf,application/pdf"
              multiple
              className="sr-only"
              aria-label={t('claims.chooseAttachments')}
              onChange={handleFileChange}
            />
            <div
              role="button"
              tabIndex={0}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  fileInputRef.current?.click()
                }
              }}
              onDragEnter={(event) => {
                event.preventDefault()
                setIsDragging(true)
              }}
              onDragOver={(event) => event.preventDefault()}
              onDragLeave={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                  setIsDragging(false)
                }
              }}
              onDrop={handleDrop}
              className={`cursor-pointer rounded-lg border-2 border-dashed p-6 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                isDragging ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'
              }`}
            >
              <UploadCloud className="mx-auto size-8 text-muted-foreground" aria-hidden="true" />
              <p className="mt-2 text-sm font-medium">{t('claims.attachmentDropzone')}</p>
              <p className="text-muted-foreground mt-1 text-xs">
                {t('claims.attachmentFormats')}
              </p>
            </div>
            {fileError && (
              <p className="text-destructive text-sm" role="alert">
                {fileError}
              </p>
            )}
            {attachments.length > 0 && (
              <ul className="space-y-2" aria-label={t('claims.selectedFiles')}>
                {attachments.map((file, index) => (
                  <li
                    key={`${file.name}-${file.size}-${index}`}
                    className="flex items-center justify-between gap-3 rounded-md border px-3 py-2 text-sm"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      {file.type === 'application/pdf' ? (
                        <FileText className="size-4 shrink-0" aria-hidden="true" />
                      ) : (
                        <Paperclip className="size-4 shrink-0" aria-hidden="true" />
                      )}
                      <span className="truncate">{file.name}</span>
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={t('claims.removeAttachment', { fileName: file.name })}
                      onClick={() => {
                        setAttachments((current) => current.filter((_, i) => i !== index))
                        setSubmitError('')
                      }}
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {submitError && (
            <p className="text-destructive text-sm" role="alert">
              {submitError}
            </p>
          )}

          <div className="flex justify-end">
            <Button type="submit" disabled={!description.trim() || createMutation.isPending}>
              {createMutation.isPending ? t('claims.submitting') : t('claims.submitButton')}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
