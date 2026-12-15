// Claims page: list of requests with a creation form and conversation thread.
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { FileQuestion, MessageSquarePlus, MessageSquareWarning, Plus } from 'lucide-react'
import { EmptyState, FormModalLayout, FormSection, StatusBadge } from '@/components/common'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Modal, ModalFooter } from '@/components/ui/modal'
import { Select } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/components/ui/toast'
import { useClaims, useCreateClaim, useTransactions } from '@/services/queries'
import type { ClaimType } from '@/types'
import { formatDate, formatMontantXOF } from '@/utils'
import { useSpaceRoutes } from '@/hooks'

const CLAIM_TYPES: ClaimType[] = ['transaction_contestee', 'carte_non_recue', 'erreur_solde', 'autre']

export function EnterpriseClaimsPage() {
  const navigate = useNavigate()
  const routes = useSpaceRoutes()
  const { t } = useTranslation()
  const { toast } = useToast()
  const { data: claims, isLoading } = useClaims()
  const { data: txPage } = useTransactions({ pageSize: 50, page: 1 })
  const createClaim = useCreateClaim()

  const [createOpen, setCreateOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const schema = z.object({
    type: z.string().min(1, t('claims.errorType')),
    object: z.string().min(3, t('claims.errorObject')),
    description: z.string().min(20, t('claims.errorDescription')),
    transactionId: z.string().optional(),
  })

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const result = schema.safeParse({
      type: formData.get('type'),
      object: formData.get('object'),
      description: formData.get('description'),
      transactionId: formData.get('transactionId') || undefined,
    })

    if (!result.success) {
      const fieldErrors: Record<string, string> = {}
      for (const issue of result.error.issues) {
        if (issue.path[0]) fieldErrors[issue.path[0] as string] = issue.message
      }
      setErrors(fieldErrors)
      return
    }

    setErrors({})
    void submitClaim(result.data)
  }

  const submitClaim = async (data: z.infer<typeof schema>) => {
    setSubmitting(true)
    try {
      await createClaim.mutateAsync({
        type: data.type as ClaimType,
        object: data.object,
        description: data.description,
        transactionId: data.transactionId,
      })
      setCreateOpen(false)
      toast.success(t('claims.created'))
    } catch {
      toast.error(t('claims.error'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t('account.claims')}</h1>
          <p className="text-muted-foreground text-sm">{t('claims.subtitle')}</p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="size-4" aria-hidden="true" />
          {t('claims.new')}
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      ) : claims && claims.length > 0 ? (
        <div className="space-y-3">
          {claims.map((claim) => (
            <Card
              key={claim.id}
              className="gap-0 cursor-pointer p-0"
              onClick={() => navigate(`${routes.reclamations}/${claim.id}`)}
            >
              <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                <div className="flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-mono text-sm font-semibold">{claim.reference}</p>
                    <StatusBadge status={claim.status} />
                    <Badge variant="secondary">{t(`claims.types.${claim.type}`)}</Badge>
                  </div>
                  <p className="font-medium">{claim.object}</p>
                  <p className="text-muted-foreground line-clamp-1 text-sm">{claim.description}</p>
                </div>
                <div className="text-right">
                  <p className="text-muted-foreground text-xs">{formatDate(claim.date)}</p>
                  <p className="text-muted-foreground mt-1 flex items-center justify-end gap-1 text-xs">
                    <MessageSquarePlus className="size-3.5" aria-hidden="true" />
                    {claim.messages.length}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <EmptyState title={t('claims.empty')} description={t('claims.emptyHint')} />
          </CardContent>
        </Card>
      )}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        bodyClassName="px-0 pb-0"
        className="rounded-2xl sm:max-w-3xl"
      >
        <form onSubmit={handleSubmit}>
          <FormModalLayout
            aside={{
              icon: MessageSquareWarning,
              title: t('formModal.claim.title'),
              description: t('formModal.claim.description'),
            }}
            title={t('claims.new')}
            hint={t('claims.newSubtitle')}
            onClose={() => setCreateOpen(false)}
            footer={
              <ModalFooter className="mt-0">
                <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                  {t('common.cancel')}
                </Button>
                <Button type="submit" disabled={submitting}>
                  <FileQuestion className="size-4" aria-hidden="true" />
                  {t('claims.submit')}
                </Button>
              </ModalFooter>
            }
          >
            <FormSection title={t('formModal.sections.details')}>
              <div className="grid gap-2">
                <Label htmlFor="claim-type">{t('claims.type')}</Label>
                <Select id="claim-type" name="type" defaultValue="" aria-invalid={!!errors.type}>
                  <option value="" disabled>
                    {t('claims.selectType')}
                  </option>
                  {CLAIM_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {t(`claims.types.${type}`)}
                    </option>
                  ))}
                </Select>
                {errors.type && <p className="text-destructive text-xs">{errors.type}</p>}
              </div>
              <div className="grid gap-2">
                <Label htmlFor="claim-object">{t('claims.object')}</Label>
                <Input id="claim-object" name="object" aria-invalid={!!errors.object} />
                {errors.object && <p className="text-destructive text-xs">{errors.object}</p>}
              </div>
              <div className="grid gap-2">
                <Label htmlFor="claim-transaction">{t('claims.linkedTxOptional')}</Label>
                <Select id="claim-transaction" name="transactionId" defaultValue="">
                  <option value="">{t('claims.noTransaction')}</option>
                  {(txPage?.items ?? []).map((tx) => (
                    <option key={tx.id} value={tx.id}>
                      {formatDate(tx.created_at)} — {tx.station_name} — {formatMontantXOF(tx.montant)}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="grid gap-2 sm:col-span-2">
                <Label htmlFor="claim-description">{t('claims.description')}</Label>
                <Textarea id="claim-description" name="description" rows={5} aria-invalid={!!errors.description} />
                {errors.description && <p className="text-destructive text-xs">{errors.description}</p>}
              </div>
            </FormSection>
          </FormModalLayout>
        </form>
      </Modal>
    </div>
  )
}
