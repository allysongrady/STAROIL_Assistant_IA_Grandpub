// One-shot notice shown on the public site after a registration request.
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router-dom'
import { CircleCheck } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Modal, ModalFooter } from '@/components/ui/modal'

const NOTICE_STATE = 'registerSubmitted'

export function RegistrationPendingNotice() {
  const { t } = useTranslation()
  const location = useLocation()
  const navigate = useNavigate()

  const state = location.state as Record<string, unknown> | null
  const emailVerified = state?.registerEmailVerified === true
  const open = state?.[NOTICE_STATE] === true || emailVerified

  const dismiss = () => navigate(location.pathname, { replace: true, state: null })

  return (
    <Modal
      open={open}
      onClose={dismiss}
      title={t(emailVerified ? 'register.verifiedTitle' : 'register.pendingTitle')}
      description={t(emailVerified ? 'register.verifiedDescription' : 'register.pendingDescription')}
      className="sm:max-w-sm"
    >
      <div className="flex flex-col items-center gap-4 py-2 text-center">
        <span className="bg-brand/15 text-brand flex size-14 items-center justify-center rounded-full">
          <CircleCheck className="size-7" aria-hidden="true" />
        </span>
        <p className="text-muted-foreground text-sm">
          {t(emailVerified ? 'register.verifiedBody' : 'register.pendingBody')}
        </p>
      </div>

      <ModalFooter>
        <Button onClick={dismiss}>{t('register.pendingHome')}</Button>
      </ModalFooter>
    </Modal>
  )
}
