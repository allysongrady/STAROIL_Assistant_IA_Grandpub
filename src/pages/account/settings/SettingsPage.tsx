// Settings page: profile, security, and notification preferences.
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { isValidPhoneNumber } from 'libphonenumber-js/max'
import {
  Bell,
  Building2,
  Save,
  ShieldCheck,
  UserRound,
} from 'lucide-react'
import { AccountSecuritySettings } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { PhoneField } from '@/components/forms'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useToast } from '@/components/ui/toast'
import { ApiError } from '@/lib'
import { useCurrentClient, useUpdateClient, useUpdateProfile, useUser } from '@/services/queries'
import { usePrefsStore } from '@/store'
import type { NotifPrefKey } from '@/store'

const NOTIF_KEYS: NotifPrefKey[] = ['recharge', 'card', 'anomaly', 'claim', 'campaign']

export function SettingsPage() {
  const { t } = useTranslation()
  const { toast } = useToast()
  const { data: user, isLoading } = useUser()
  const updateProfile = useUpdateProfile()
  const notifPrefs = usePrefsStore((s) => s.notifPrefs)
  const setNotifPref = usePrefsStore((s) => s.setNotifPref)

  const [profileErrors, setProfileErrors] = useState<Record<string, string>>({})
  const [savingProfile, setSavingProfile] = useState(false)
  const [activeTab, setActiveTab] = useState('profile')

  const { data: currentClient, isLoading: clientLoading } = useCurrentClient()
  const updateCompany = useUpdateClient()
  const [companyErrors, setCompanyErrors] = useState<Record<string, string>>({})
  const [savingCompany, setSavingCompany] = useState(false)

  const profileSchema = z.object({
    firstName: z.string().trim().min(2, t('settings.errorName')).max(150, t('settings.errorName')),
    lastName: z.string().trim().min(2, t('settings.errorName')).max(150, t('settings.errorName')),
    email: z.string().trim().email(t('settings.errorEmail')).max(254, t('settings.errorEmail')),
    phone: z
      .string()
      .trim()
      .refine((value) => isValidPhoneNumber(value), t('settings.errorPhone'))
      .max(20, t('settings.errorPhone')),
  })

  const companySchema = z.object({
    raison_sociale: z.string().min(2, t('settings.errorName')),
    telephone: z
      .string()
      .refine((value) => isValidPhoneNumber(value), t('settings.errorPhone')),
    email: z.string().email(t('settings.errorEmail')),
    numero_nif: z.string().optional(),
    adresse: z.string().optional(),
    contact_nom: z.string().optional(),
    contact_telephone: z
      .string()
      .optional()
      .refine(
        (value) => value === undefined || value === '' || isValidPhoneNumber(value),
        t('settings.errorPhone'),
      ),
    contact_email: z.string().email(t('settings.errorEmail')).optional(),
  })

  const handleSaveProfile = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!user) return
    const formData = new FormData(event.currentTarget)
    const result = profileSchema.safeParse({
      firstName: formData.get('firstName'),
      lastName: formData.get('lastName'),
      email: formData.get('email'),
      phone: formData.get('phone'),
    })
    if (!result.success) {
      const fieldErrors: Record<string, string> = {}
      for (const issue of result.error.issues) {
        if (issue.path[0]) fieldErrors[issue.path[0] as string] = issue.message
      }
      setProfileErrors(fieldErrors)
      toast.error(t('settings.formError'))
      return
    }
    setProfileErrors({})
    setSavingProfile(true)
    try {
      await updateProfile.mutateAsync({
        firstName: result.data.firstName,
        lastName: result.data.lastName,
        email: result.data.email,
        phone: result.data.phone,
      })
      toast.success(t('settings.saved'))
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : t('settings.formError'))
    } finally {
      setSavingProfile(false)
    }
  }

  const handleSaveCompany = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!currentClient) return
    const formData = new FormData(event.currentTarget)
    const read = (key: string) => {
      const value = (formData.get(key) as string) ?? ''
      return value.trim() || undefined
    }
    const result = companySchema.safeParse({
      raison_sociale: read('raison_sociale'),
      telephone: read('telephone'),
      email: read('email') ?? '',
      numero_nif: read('numero_nif'),
      adresse: read('adresse'),
      contact_nom: read('contact_nom'),
      contact_telephone: read('contact_telephone'),
      contact_email: read('contact_email') ?? '',
    })
    if (!result.success) {
      const fieldErrors: Record<string, string> = {}
      for (const issue of result.error.issues) {
        if (issue.path[0]) fieldErrors[issue.path[0] as string] = issue.message
      }
      setCompanyErrors(fieldErrors)
      toast.error(t('settings.formError'))
      return
    }
    setCompanyErrors({})
    setSavingCompany(true)
    try {
      await updateCompany.mutateAsync({
        id: currentClient.id,
        payload: {
          ...result.data,
          email: result.data.email || undefined,
          contact_email: result.data.contact_email || undefined,
        },
      })
      toast.success(t('settings.companySaved'))
    } catch {
      toast.error(t('settings.formError'))
    } finally {
      setSavingCompany(false)
    }
  }

  const fieldError = (errors: Record<string, string>, key: string) =>
    errors[key] ? <p className="text-destructive text-xs">{errors[key]}</p> : null

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 w-full rounded-xl" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t('account.settings')}</h1>
        <p className="text-muted-foreground text-sm">{t('settings.subtitle')}</p>
      </div>

      <Tabs defaultValue="profile" value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="flex-wrap">
          <TabsTrigger type="button" value="profile">
            <UserRound className="size-4" aria-hidden="true" />
            {t('settings.tabProfile')}
          </TabsTrigger>
          {user?.type === 'entreprise' && (
            <TabsTrigger type="button" value="company">
              <Building2 className="size-4" aria-hidden="true" />
              {t('settings.tabCompany')}
            </TabsTrigger>
          )}
          <TabsTrigger type="button" value="security">
            <ShieldCheck className="size-4" aria-hidden="true" />
            {t('settings.tabSecurity')}
          </TabsTrigger>
          <TabsTrigger type="button" value="notifications">
            <Bell className="size-4" aria-hidden="true" />
            {t('settings.tabNotifications')}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profile" forceMount>
          <Card>
            <CardHeader>
              <CardTitle>{t('settings.profileTitle')}</CardTitle>
              <CardDescription>{t('settings.profileSubtitle')}</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveProfile} className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="firstName">{t('settings.firstName')}</Label>
                  <Input
                    id="firstName"
                    name="firstName"
                    defaultValue={user?.firstName}
                    aria-invalid={!!profileErrors.firstName}
                  />
                  {fieldError(profileErrors, 'firstName')}
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="lastName">{t('settings.lastName')}</Label>
                  <Input
                    id="lastName"
                    name="lastName"
                    defaultValue={user?.lastName}
                    aria-invalid={!!profileErrors.lastName}
                  />
                  {fieldError(profileErrors, 'lastName')}
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="email">{t('settings.email')}</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    defaultValue={user?.email}
                    aria-invalid={!!profileErrors.email}
                  />
                  {fieldError(profileErrors, 'email')}
                </div>
                <div className="grid gap-2">
                  <PhoneField
                    id="phone"
                    name="phone"
                    defaultValue={user?.phone}
                    label={t('settings.phone')}
                    error={profileErrors.phone}
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="accountType">{t('settings.accountType')}</Label>
                  <Select id="accountType" defaultValue={user?.type ?? ''} disabled>
                    <option value="" disabled>
                      {t('settings.typeUnknown')}
                    </option>
                    <option value="particulier">{t('settings.typeParticulier')}</option>
                    <option value="entreprise">{t('settings.typeEntreprise')}</option>
                  </Select>
                </div>
                <div className="sm:col-span-2">
                  <Button type="submit" disabled={savingProfile}>
                    <Save className="size-4" aria-hidden="true" />
                    {t('settings.save')}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security" forceMount>
          <AccountSecuritySettings />
        </TabsContent>

        <TabsContent value="notifications" forceMount>
          <Card>
            <CardHeader>
              <CardTitle>{t('settings.notificationsTitle')}</CardTitle>
              <CardDescription>{t('settings.notificationsSubtitle')}</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3">
              {NOTIF_KEYS.map((key) => (
                <div key={key} className="border-muted flex items-center justify-between gap-4 rounded-lg border p-4">
                  <div>
                    <p className="font-medium">{t(`settings.prefs.${key}`)}</p>
                    <p className="text-muted-foreground text-sm">{t(`settings.prefs.${key}Hint`)}</p>
                  </div>
                  <Switch checked={notifPrefs[key]} onCheckedChange={(checked) => setNotifPref(key, checked)} />
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {user?.type === 'entreprise' && (
          <TabsContent value="company" forceMount>
            <Card>
              <CardHeader>
                <CardTitle>{t('settings.companyTitle')}</CardTitle>
                <CardDescription>{t('settings.companySubtitle')}</CardDescription>
              </CardHeader>
              <CardContent>
                {clientLoading ? (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                ) : (
                  <form onSubmit={handleSaveCompany} className="grid gap-4 sm:grid-cols-2">
                  <div className="grid gap-2">
                    <Label htmlFor="raison_sociale">{t('settings.raisonSociale')}<span className="text-destructive">*</span></Label>
                    <Input
                      id="raison_sociale"
                      name="raison_sociale"
                      defaultValue={currentClient?.raison_sociale}
                      aria-invalid={!!companyErrors.raison_sociale}
                    />
                    {fieldError(companyErrors, 'raison_sociale')}
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="numero_nif">{t('settings.numeroNif')}</Label>
                    <Input id="numero_nif" name="numero_nif" defaultValue={currentClient?.numero_nif ?? ''} />
                  </div>
                  <div className="grid gap-2">
                    <PhoneField
                      id="company-telephone"
                      name="telephone"
                      defaultValue={currentClient?.telephone}
                      label={t('settings.telephone')}
                      error={companyErrors.telephone}
                      required
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="company-email">{t('settings.email')}</Label>
                    <Input
                      id="company-email"
                      name="email"
                      type="email"
                      defaultValue={currentClient?.email ?? ''}
                      aria-invalid={!!companyErrors.email}
                    />
                    {fieldError(companyErrors, 'email')}
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="adresse">{t('settings.adresse')}</Label>
                    <Input id="adresse" name="adresse" defaultValue={currentClient?.adresse ?? ''} />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="contact_nom">{t('settings.contactNom')}</Label>
                    <Input id="contact_nom" name="contact_nom" defaultValue={currentClient?.contact_nom ?? ''} />
                  </div>
                  <div className="grid gap-2">
                    <PhoneField
                      id="contact_telephone"
                      name="contact_telephone"
                      defaultValue={currentClient?.contact_telephone ?? ''}
                      label={t('settings.contactTelephone')}
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="contact_email">{t('settings.contactEmail')}</Label>
                    <Input
                      id="contact_email"
                      name="contact_email"
                      type="email"
                      defaultValue={currentClient?.contact_email ?? ''}
                      aria-invalid={!!companyErrors.contact_email}
                    />
                    {fieldError(companyErrors, 'contact_email')}
                  </div>
                  <div className="sm:col-span-2">
                    <Button type="submit" disabled={savingCompany}>
                      <Save className="size-4" aria-hidden="true" />
                      {t('settings.save')}
                    </Button>
                  </div>
                  </form>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>
    </div>
  )
}
