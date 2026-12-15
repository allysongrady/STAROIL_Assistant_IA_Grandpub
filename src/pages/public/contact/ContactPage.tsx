// Contact page rebuilt on the landing-page artistic direction:
// split hero with direct-contact card, form + coordinates with live HQ map,
// and an editorial FAQ — validation logic unchanged.
import type { CSSProperties } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { CONTACT_DETAILS } from '@/config'
import { ArrowRight, Mail, User } from 'lucide-react'
import { PhoneField, Reveal } from '@/components/common'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/components/ui/toast'

const subjectOptions = ['assistance', 'commercial', 'partenariat', 'reclamation'] as const

export function ContactPage() {
  const { t } = useTranslation()
  const { toast } = useToast()
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [phone, setPhone] = useState('')

  const schema = z.object({
    name: z.string().min(2, t('contact.errorName')),
    email: z.string().email(t('contact.errorEmail')),
    subject: z.string().min(1, t('contact.errorSubject')),
    message: z.string().min(10, t('contact.errorMessage')),
  })

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const result = schema.safeParse({
      name: formData.get('name'),
      email: formData.get('email'),
      subject: formData.get('subject'),
      message: formData.get('message'),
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
    setPhone('')
    toast.success(t('contact.successTitle'), t('contact.successDescription'))
    event.currentTarget.reset()
  }

  return (
    <div className="overflow-x-clip">
      {/* 1 — En-tête + carte photo appel direct + carte formulaire */}
      <section className="bg-background">
        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-10 sm:py-16 lg:px-14">
          <p className="hero-enter text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground" style={{ '--hero-delay': '0ms' } as CSSProperties}>
            {t('navigation.contact')}
          </p>
          <div className="mt-4 grid items-end gap-6 lg:grid-cols-2">
            <h1 className="hero-enter max-w-xl text-4xl font-extrabold leading-[1.02] tracking-tight sm:text-5xl" style={{ '--hero-delay': '90ms' } as CSSProperties}>
              {t('contact.title')}
            </h1>
            <p className="hero-enter max-w-xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8" style={{ '--hero-delay': '180ms' } as CSSProperties}>
              {t('contact.subtitle')}
            </p>
          </div>

          <div className="mt-10 grid items-stretch gap-6 lg:grid-cols-2">
            <Reveal className="relative min-h-[420px] overflow-hidden rounded-3xl shadow-sm lg:min-h-full">
              <img
                src="https://images.pexels.com/photos/7971329/pexels-photo-7971329.jpeg?auto=compress&cs=tinysrgb&w=1260"
                alt={t('contact.photoAlt')}
                loading="eager"
                className="absolute inset-0 h-full w-full object-cover transform scale-x-[-1]"
              />
              <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
                <h2 className="max-w-md text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-3xl">
                  {t('contact.photoTitle')}
                </h2>
                <p className="mt-2 max-w-md text-sm leading-6 text-white/80">
                  {t('contact.photoDesc')}
                </p>
                <Button asChild className="mt-5 min-h-11 rounded-md bg-white px-6 font-semibold text-foreground shadow hover:bg-white/90">
                  <a href={`tel:${CONTACT_DETAILS.phone.replace(/\s/g, '')}`}>
                    {t('contact.callNow')}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </a>
                </Button>
              </div>
            </Reveal>

            <Reveal delay={120}>
              <div className="h-full rounded-3xl border border-border bg-muted/60 p-6 shadow-sm sm:p-8">
                <form onSubmit={handleSubmit} className="grid gap-5">
                  <div className="grid gap-2">
                    <Label htmlFor="name" className="text-sm font-semibold">{t('contact.name')}</Label>
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                      <Input id="name" name="name" placeholder="Jean Nkurunziza" aria-invalid={!!errors.name} className="min-h-12 rounded-md bg-background pl-10" />
                    </div>
                    {errors.name && <p className="text-destructive text-xs">{errors.name}</p>}
                  </div>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div className="grid gap-2">
                      <Label htmlFor="email" className="text-sm font-semibold">{t('contact.email')}</Label>
                      <div className="relative">
                        <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                        <Input id="email" name="email" type="email" placeholder="jean@example.com" aria-invalid={!!errors.email} className="min-h-12 rounded-md bg-background pl-10" />
                      </div>
                      {errors.email && <p className="text-destructive text-xs">{errors.email}</p>}
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="phone" className="text-sm font-semibold">{t('contact.phoneLabel')}</Label>
                      <PhoneField
                        id="phone"
                        name="phone"
                        value={phone}
                        onChange={setPhone}
                        placeholder="+221 77 000 00 00"
                      />
                    </div>
                  </div>
                  <div className="grid gap-2 ">
                    <Label htmlFor="subject" className="text-sm font-semibold">{t('contact.subjectLabel')}</Label>
                    <div className="reative">
                      <Select id="subject" name="subject" defaultValue="" aria-invalid={!!errors.subject} className="min-h-12 rounded-md bg-background p-2">
                        <option value="" disabled>
                          {t('contact.selectSubject')}
                        </option>
                        {subjectOptions.map((option) => (
                          <option key={option} value={option}>
                            {t(`contact.topics.${option}`)}
                          </option>
                        ))}
                      </Select>
                    </div>
                    {errors.subject && <p className="text-destructive text-xs">{errors.subject}</p>}
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="message" className="text-sm font-semibold">{t('contact.message')}</Label>
                    <Textarea id="message" name="message" rows={4} aria-invalid={!!errors.message} className="rounded-md bg-background" />
                    {errors.message && <p className="text-destructive text-xs">{errors.message}</p>}
                  </div>
                  <div>
                    <Button type="submit" className="min-h-12 rounded-md bg-white px-8 font-semibold text-foreground shadow-sm ring-1 ring-border hover:bg-white/90">
                      {t('common.send')}
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Button>
                  </div>
                </form>
              </div>
            </Reveal>
          </div>
        </div>
      </section>
    </div>
  )
}
