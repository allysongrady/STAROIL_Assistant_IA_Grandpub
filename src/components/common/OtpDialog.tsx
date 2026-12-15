// OTP confirmation dialog used for sensitive actions (block, recharge, transfer, ticket).
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LoaderCircle } from 'lucide-react'
import { mockApi } from '@/services/mock'
import { useToast } from '@/components/ui'
import { Button } from '@/components/ui/button'
import { Modal, ModalFooter } from '@/components/ui/modal'
import { cn } from '@/lib/utils'

interface OtpDialogProps {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  onConfirm: () => Promise<void>
  confirmLabel: string
}

const RESEND_SECONDS = 30

export function OtpDialog({
  open,
  onClose,
  title,
  description,
  onConfirm,
  confirmLabel,
}: OtpDialogProps) {
  const { t } = useTranslation()
  const { toast, error } = useToast()
  const [code, setCode] = useState('')
  const [countdown, setCountdown] = useState(RESEND_SECONDS)
  const [attempts, setAttempts] = useState(0)
  const [verifying, setVerifying] = useState(false)
  const [blocked, setBlocked] = useState(false)
  const [wasOpen, setWasOpen] = useState(open)

  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setCode('')
      setAttempts(0)
      setBlocked(false)
      setCountdown(RESEND_SECONDS)
    }
  }

  useEffect(() => {
    if (!open || countdown <= 0) return
    const id = window.setInterval(() => {
      setCountdown((c) => (c > 0 ? c - 1 : 0))
    }, 1000)
    return () => window.clearInterval(id)
  }, [open, countdown])

  const handleResend = async () => {
    await mockApi.sendOtp()
    setCountdown(RESEND_SECONDS)
    toast.success(t('auth.otpSent'))
  }

  const handleConfirm = async () => {
    if (code.length !== 6 || blocked) return
    setVerifying(true)
    try {
      const result = await mockApi.verifyOtp(code)
      if (result.ok) {
        await onConfirm()
        onClose()
      } else {
        const nextAttempts = attempts + 1
        setAttempts(nextAttempts)
        if (nextAttempts >= 3) {
          setBlocked(true)
          error(t('auth.otpBlocked'))
        } else {
          error(t('auth.otpInvalid'), t('auth.otpAttemptsLeft', { count: 3 - nextAttempts }))
        }
      }
    } finally {
      setVerifying(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description ?? t('auth.otpHint')}
    >
      <div className="grid gap-4">
        <div className="flex justify-center gap-2">
          {Array.from({ length: 6 }).map((_, index) => (
            <span
              key={index}
              className={cn(
                'flex h-11 w-9 items-center justify-center rounded-md border text-lg font-semibold',
                code[index] ? 'border-primary text-foreground' : 'text-muted-foreground',
              )}
            >
              {code[index] ?? '·'}
            </span>
          ))}
        </div>
        <input
          autoFocus
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={6}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
          className="sr-only"
          aria-label={t('auth.otpLabel')}
        />
        <div className="flex items-center justify-center gap-2 text-sm">
          <button
            type="button"
            className="text-muted-foreground hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
            onClick={handleResend}
            disabled={countdown > 0 || blocked}
          >
            {t('auth.resendCode')}
            {countdown > 0 && ` (${countdown}s)`}
          </button>
        </div>
        {blocked && (
          <p className="text-destructive text-center text-sm">{t('auth.otpBlockedHint')}</p>
        )}
        <ModalFooter>
          <Button variant="outline" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={code.length !== 6 || verifying || blocked}
          >
            {verifying && <LoaderCircle className="size-4 animate-spin" />}
            {confirmLabel}
          </Button>
        </ModalFooter>
      </div>
    </Modal>
  )
}
