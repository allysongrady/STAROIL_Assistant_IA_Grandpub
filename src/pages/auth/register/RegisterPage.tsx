// Register page: account type tabs, multi-step form, CGU.
// Source unique : src/pages/auth/register/constants.
// - 4 tabs identités (particulier/entreprise) + 3 étapes par type.
// - Validation Zod par étape (schémas réutilisés).
import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, ArrowRight, Building2, LoaderCircle, User, UserPlus } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { ApiError, ApiNetworkError } from '@/lib'
import { ROUTE_PATHS } from '@/routes/routes'
import { cn } from '@/lib/utils'
import { AuthCard } from '@/pages/auth/components'

import {
  RegisterCompanyFields,
  RegisterIdentityFields,
  RegisterIndividualFields,
  RegisterSecurityFields,
  RegisterStepper,
} from './components'
import {
  ACCOUNT_TYPES,
  createStepSchema,
  EMPTY_REGISTER_FORM,
  REGISTER_STEPS,
  registerCompanySchema,
  registerIndividualSchema,
} from './constants'
import { extractFieldErrors, registerClient } from './services'
import type { AccountType, RegisterFieldChange, RegisterFormValues } from './types'

const TAB_ICONS = {
  particulier: User,
  entreprise: Building2,
} as const

type FieldErrors = Record<string, string | undefined>

export function RegisterPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [type, setType] = useState<AccountType>('particulier')
  const [stepIndex, setStepIndex] = useState(0)
  const [form, setForm] = useState<RegisterFormValues>(EMPTY_REGISTER_FORM)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const steps = REGISTER_STEPS[type]
  const currentStep = steps[stepIndex]
  const isLastStep = stepIndex === steps.length - 1
  const allFields = steps.flatMap((step) => step.fields)

  const handleTypeChange = (accountType: AccountType) => {
    setType(accountType)
    setStepIndex(0)
    setErrors({})
    setSubmitError(null)
  }

  const handleChange: RegisterFieldChange = (name, value) => {
    setForm((previous) => ({ ...previous, [name]: value }))
    setErrors((previous) => ({ ...previous, [name]: undefined }))
    setSubmitError(null)
  }

  const collectErrors = (issues: { path: PropertyKey[]; message: string }[]): FieldErrors => {
    const fieldErrors: FieldErrors = {}
    for (const issue of issues) {
      const field = String(issue.path[0] ?? '')
      if (field) fieldErrors[field] = t(issue.message, { defaultValue: issue.message })
    }
    return fieldErrors
  }

  const handleNext = () => {
    const result = createStepSchema(currentStep.fields).safeParse(form)
    if (!result.success) {
      setErrors(collectErrors(result.error.issues))
      return
    }
    setErrors({})
    setSubmitError(null)
    setStepIndex((index) => Math.min(index + 1, steps.length - 1))
  }

  const handleBack = () => {
    setErrors({})
    setStepIndex((index) => Math.max(index - 1, 0))
  }

  // Moves to the step owning the first rejected field so the user sees it.
  const focusFirstError = (fieldErrors: FieldErrors) => {
    const target = steps.findIndex((step) =>
      step.fields.some((field) => fieldErrors[field] !== undefined),
    )
    if (target >= 0) setStepIndex(target)
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const schema = type === 'entreprise' ? registerCompanySchema : registerIndividualSchema
    const result = schema.safeParse(form)

    if (!result.success) {
      const fieldErrors = collectErrors(result.error.issues)
      setErrors(fieldErrors)
      focusFirstError(fieldErrors)
      return
    }

    setErrors({})
    setSubmitError(null)
    setSubmitting(true)

    try {
      const registration = await registerClient(form, type)
      // Le backend confirme l'envoi de l'OTP par email : on redirige directement
      // vers la page de saisie du code, sans message intermédiaire.
      const email = registration.client_email?.trim().toLowerCase() || form.email.trim().toLowerCase()
      sessionStorage.setItem('emailVerificationEmail', email)
      sessionStorage.setItem('emailVerificationMessage', registration.message ?? '')
      navigate(ROUTE_PATHS.auth.verifyEmail, {
        state: { email, message: registration.message },
        replace: true,
      })
    } catch (error) {
      if (error instanceof ApiNetworkError) {
        setSubmitError(
          error.failure === 'timeout'
            ? t('register.errorTimeout')
            : t('register.errorNetwork'),
        )
      } else if (error instanceof ApiError && error.status === 400) {
        const { fieldErrors, globalError } = extractFieldErrors(error.payload, allFields)
        setErrors(fieldErrors)
        focusFirstError(fieldErrors)
        setSubmitError(
          globalError ??
            (Object.keys(fieldErrors).length === 0 ? t('register.errorSubmit') : null),
        )
      } else if (error instanceof ApiError) {
        setSubmitError(t('register.errorServer', { status: error.status }))
      } else {
        console.error('Unexpected registration submission error:', error)
        setSubmitError(t('register.errorSubmit'))
      }
      setSubmitting(false)
    }
  }

  const renderStep = () => {
    if (currentStep.id === 'identity') {
      return <RegisterIdentityFields form={form} errors={errors} onChange={handleChange} />
    }
    if (currentStep.id === 'company') {
      return <RegisterCompanyFields form={form} errors={errors} onChange={handleChange} />
    }
    if (currentStep.id === 'details' || currentStep.id === 'address') {
      return <RegisterIndividualFields form={form} errors={errors} onChange={handleChange} />
    }
    if (currentStep.id === 'security') {
      return (
        <div className="grid gap-4">
          <RegisterSecurityFields form={form} errors={errors} onChange={handleChange} />
          <div className="sm:col-span-2">
            <p className="bg-muted/60 text-muted-foreground rounded-lg px-3 py-2 text-sm">
              {t('register.validationNotice')}
            </p>
            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                name="cgu"
                required
                className="text-brand mt-0.5 size-4 rounded border"
              />
              <span className="text-muted-foreground">
                {t('register.cgu')}{' '}
                <Link to={ROUTE_PATHS.home} className="text-brand underline-offset-2 hover:underline">
                  {t('register.cguLink')}
                </Link>
              </span>
            </label>
          </div>
        </div>
      )
    }
    return (
      <div className="grid gap-4">
        <p className="bg-muted/60 text-muted-foreground rounded-lg px-3 py-2 text-sm">
          {t('register.validationNotice')}
        </p>
        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            name="cgu"
            required
            className="text-brand mt-0.5 size-4 rounded border"
          />
          <span className="text-muted-foreground">
            {t('register.cgu')}{' '}
            <Link to={ROUTE_PATHS.home} className="text-brand underline-offset-2 hover:underline">
              {t('register.cguLink')}
            </Link>
          </span>
        </label>
      </div>
    )
  }

  return (
    <AuthCard
      className="max-w-2xl"
      icon={UserPlus}
      title={t('register.title')}
      description={t('register.subtitle')}
      footer={
        <p className="text-muted-foreground text-sm">
          {t('auth.hasAccount')}{' '}
          <Link
            to={ROUTE_PATHS.auth.login}
            className="text-brand font-medium hover:underline"
          >
            {t('auth.login')}
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="grid gap-5" aria-busy={submitting}>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {ACCOUNT_TYPES.map((accountType) => {
            const Icon = TAB_ICONS[accountType]
            const active = type === accountType
            return (
              <button
                key={accountType}
                type="button"
                onClick={() => handleTypeChange(accountType)}
                aria-pressed={active}
                className={cn(
                  'flex items-center gap-3 rounded-xl border border-border bg-background/60 p-3 text-left transition-colors hover:bg-accent/60',
                  active && 'border-brand/60 bg-brand/10',
                )}
              >
                <span
                  className={cn(
                    'flex size-9 shrink-0 items-center justify-center rounded-lg',
                    active ? 'bg-brand text-brand-foreground' : 'bg-muted text-muted-foreground',
                  )}
                >
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-foreground">
                    {t(`register.type.${accountType}`)}
                  </span>
                  <span className="text-muted-foreground block text-xs leading-tight">
                    {t(`register.type.${accountType}Desc`)}
                  </span>
                </span>
              </button>
            )
          })}
        </div>

        <RegisterStepper steps={steps} currentIndex={stepIndex} />

        {submitError && (
          <p
            role="alert"
            className="border-destructive/30 bg-destructive/10 text-destructive rounded-lg border px-3 py-2 text-sm"
          >
            {submitError}
          </p>
        )}

        <div className="grid min-h-[31rem] content-start sm:min-h-[16rem]">
          {renderStep()}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
          <Button
            type="button"
            variant="ghost"
            onClick={handleBack}
            disabled={stepIndex === 0 || submitting}
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            {t('register.back')}
          </Button>

          {isLastStep ? (
            <Button type="submit" size="lg" disabled={submitting} className="min-w-44">
              {submitting && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
              {t('register.submit')}
            </Button>
          ) : (
            <Button type="button" size="lg" onClick={handleNext} className="min-w-44">
              {t('register.next')}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          )}
        </div>
      </form>
    </AuthCard>
  )
}
