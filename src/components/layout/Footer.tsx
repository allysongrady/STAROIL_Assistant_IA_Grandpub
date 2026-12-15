// Site-wide footer: brand summary, public navigation, verified contact details and language.
import { ArrowUpRight, Mail, MapPin, Phone } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { LanguageSwitcher, Logo } from '@/components/common'
import { CONTACT_DETAILS } from '@/config'
import { PUBLIC_NAVIGATION_ITEMS } from '@/navigation'
import { ROUTE_PATHS } from '@/routes/routes'

export function Footer() {
  const { t } = useTranslation()
  const year = new Date().getFullYear()

  return (
    <footer className="bg-navy text-navy-foreground">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
        <div className="grid gap-10 border-b border-navy-foreground/15 pb-10 sm:grid-cols-2 lg:grid-cols-[1.1fr_0.8fr_1fr_auto] lg:gap-12">
          <div className="max-w-sm space-y-4">
            <Link to={ROUTE_PATHS.home} className="inline-flex items-center gap-2 rounded-md">
              <Logo className="h-9" ariaLabel={t('app.name')} />
            </Link>
            <p className="text-sm leading-6 text-navy-foreground/75">
              {t('footer.description')}
            </p>
            <Link
              to={ROUTE_PATHS.contact}
              className="inline-flex min-h-10 items-center gap-2 text-sm font-medium text-navy-foreground underline decoration-navy-foreground/35 underline-offset-4 transition-colors hover:text-[#ff4b00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-foreground"
            >
              {t('footer.contactLink')}
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
          </div>

          <nav aria-label={t('footer.quickLinks')} className="space-y-4">
            <h2 className="text-xs font-medium uppercase tracking-[0.12em] text-navy-foreground/70">
              {t('footer.quickLinks')}
            </h2>
            <ul className="grid grid-flow-col grid-cols-2 grid-rows-4 gap-x-5 gap-y-2 text-sm">
              {PUBLIC_NAVIGATION_ITEMS.map((item) => (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    className="inline-flex min-h-8 items-center text-navy-foreground/75 transition-colors hover:text-[#ff4b00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-foreground"
                  >
                    {t(item.labelKey)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <section aria-labelledby="footer-contact-title" className="space-y-4">
            <h2 id="footer-contact-title" className="text-xs font-medium uppercase tracking-[0.12em] text-navy-foreground/70">
              {t('footer.contactHeading')}
            </h2>
            <address className="not-italic">
              <ul className="space-y-3 text-sm text-navy-foreground/80">
                <li className="flex items-start gap-3">
                  <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span>{t('contact.addressValue')}</span>
                </li>
                <li className="flex items-start gap-3">
                  <Phone className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <a className="underline decoration-navy-foreground/30 underline-offset-4 transition-colors hover:text-[#ff4b00]" href={`tel:${CONTACT_DETAILS.phone.replaceAll(' ', '')}`}>
                    {CONTACT_DETAILS.phone}
                  </a>
                </li>
                <li className="flex items-start gap-3">
                  <Mail className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <a className="break-all underline decoration-navy-foreground/30 underline-offset-4 transition-colors hover:text-[#ff4b00]" href={`mailto:${CONTACT_DETAILS.email}`}>
                    {CONTACT_DETAILS.email}
                  </a>
                </li>
              </ul>
            </address>
          </section>

          <div className="space-y-3 justify-self-start">
            <h2 className="text-xs font-medium uppercase tracking-[0.12em] text-navy-foreground/70">
              {t('footer.language')}
            </h2>
            <LanguageSwitcher />
          </div>
        </div>

        <div className="pt-6 text-sm text-navy-foreground/70">
          <p>© {year} {t('app.name')}. {t('footer.rights')}</p>
        </div>
      </div>
    </footer>
  )
}
