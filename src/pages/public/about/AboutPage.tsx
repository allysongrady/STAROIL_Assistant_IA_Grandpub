// About page built from the UX spec (data questions -> /contact
// since no privacy page exists yet):
// navy hero with animated counters, mission, before/after, services,
// commitments with proof, security card, FAQ and navy final CTA.
// Orange is reserved for the two CTAs; content readable without animation.
import type { CSSProperties } from 'react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Check,
  ChevronDown,
  FileText,
  KeyRound,
  Lock,
  ShieldCheck,
  X,
} from 'lucide-react'
import { Reveal } from '@/components/common'
import { ServicesShowcase } from '@/components/about'
import { useReveal } from '@/hooks'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ROUTE_PATHS } from '@/routes/routes'
import { useStations } from '@/services/queries'

function reducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

/** Compteur animé au scroll, valeur directe si prefers-reduced-motion. */
function Counter({ value, suffix = '' }: { value: number; suffix?: string }) {
  const { ref, visible } = useReveal<HTMLSpanElement>()
  const [display, setDisplay] = useState(0)
  const done = useRef(false)

  useEffect(() => {
    if (!visible || done.current) return
    done.current = true
    if (reducedMotion()) {
      setDisplay(value)
      return
    }
    let raf = 0
    const start = performance.now()
    const duration = 1200
    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1)
      setDisplay(Math.round(value * (1 - Math.pow(1 - progress, 3))))
      if (progress < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [visible, value])

  return (
    <span ref={ref}>
      {display}
      {suffix}
    </span>
  )
}

const ABOUT_HERO_IMAGE =
  'https://images.pexels.com/photos/9301197/pexels-photo-9301197.jpeg?auto=compress&cs=tinysrgb&w=2400'

const PAIRS = [
  { beforeKey: 'about.pair1Before', afterKey: 'about.pair1After' },
  { beforeKey: 'about.pair2Before', afterKey: 'about.pair2After' },
  { beforeKey: 'about.pair3Before', afterKey: 'about.pair3After' },
] as const

const ENGAGEMENTS = [
  { titleKey: 'about.engTranspTitle', textKey: 'about.engTranspText', proofKey: 'about.engTranspProof' },
  { titleKey: 'about.engSecTitle', textKey: 'about.engSecText', proofKey: 'about.engSecProof' },
  { titleKey: 'about.engProxTitle', textKey: 'about.engProxText', proofKey: 'about.engProxProof' },
  { titleKey: 'about.engSimpTitle', textKey: 'about.engSimpText', proofKey: 'about.engSimpProof' },
] as const

const SECURITY_POINTS = [
  {
    icon: ShieldCheck,
    textKey: 'about.secOtp',
    img: 'https://images.pexels.com/photos/39916918/pexels-photo-39916918.jpeg?auto=compress&cs=tinysrgb&w=1260',
    altKey: 'about.secImgOtpAlt',
  },
  {
    icon: KeyRound,
    textKey: 'about.secPin',
    img: 'https://images.pexels.com/photos/40132884/pexels-photo-40132884.jpeg?auto=compress&cs=tinysrgb&w=1260',
    altKey: 'about.secImgPinAlt',
  },
  {
    icon: FileText,
    textKey: 'about.secReceipt',
    img: 'https://images.pexels.com/photos/6406691/pexels-photo-6406691.jpeg?auto=compress&cs=tinysrgb&w=1260',
    altKey: 'about.secImgReceiptAlt',
  },
  {
    icon: Lock,
    textKey: 'about.secPassword',
    img: 'https://images.pexels.com/photos/5083010/pexels-photo-5083010.jpeg?auto=compress&cs=tinysrgb&w=1260',
    altKey: 'about.secImgPasswordAlt',
  },
] as const

const FAQ = [
  { qKey: 'about.faqWhatQ', aKey: 'about.faqWhatA', link: null },
  { qKey: 'about.faqAccountQ', aKey: 'about.faqAccountA', link: { labelKey: 'about.faqAccountLink', to: ROUTE_PATHS.auth.register } },
  { qKey: 'about.faqPayQ', aKey: 'about.faqPayA', link: null },
  { qKey: 'about.faqLoyQ', aKey: 'about.faqLoyA', link: null },
] as const

export function AboutPage() {
  const { t } = useTranslation()
  const { data: stations, isLoading } = useStations()
  const stationCount = stations?.length ?? 0
  const cityCount = new Set((stations ?? []).map((s) => s.city)).size

  return (
    <div className="overflow-x-clip">
      {/* 1 — Hero clair façon "About Us" : titre à gauche, promesse à droite, visuel large, 4 chiffres */}
      <section aria-labelledby="about-hero-title" className="bg-background">
        <div className="mx-auto max-w-7xl px-5 pb-12 pt-12 sm:px-10 sm:pt-16 lg:px-14 lg:pt-20">
          <p className="hero-enter text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground" style={{ '--hero-delay': '0ms' } as CSSProperties}>
            Star Oil <span aria-hidden="true" className="mx-1 text-[#ff4b00]">/</span> {t('about.heroEyebrow')}
          </p>

          <div className="mt-5 grid gap-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-end lg:gap-12">
            <h1
              id="about-hero-title"
              className="hero-enter max-w-xl text-4xl font-extrabold leading-[1.04] tracking-tight text-foreground sm:text-5xl lg:text-[3.4rem]"
              style={{ '--hero-delay': '90ms' } as CSSProperties}
            >
              {t('about.heroTitle')}
            </h1>
            <div className="hero-enter" style={{ '--hero-delay': '180ms' } as CSSProperties}>
              <p className="max-w-xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
                {t('about.heroSubtitle')}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Button asChild className="min-h-12 rounded-md bg-[#ff4b00] px-6 text-base font-semibold text-white hover:bg-[#e34200]" variant={'secondary'}>
                  <Link to={ROUTE_PATHS.stations}>
                    {t('home.ctaStations')}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild variant="outline" className="min-h-12 rounded-md border-border px-6 text-base font-semibold">
                  <Link to={ROUTE_PATHS.auth.register}>
                    {t('home.createAccount')}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>

          <div className="hero-enter relative mt-10 overflow-hidden rounded-2xl border border-border shadow-sm" style={{ '--hero-delay': '260ms' } as CSSProperties}>
            <img
              src={ABOUT_HERO_IMAGE}
              alt={t('about.heroImageAlt')}
              loading="eager"
              className="hero-image-kenburns h-[280px] w-full object-cover sm:h-[380px] lg:h-[440px]"
            />
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-brand/25 via-transparent to-transparent" />
            <p className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-md bg-background/95 py-2 pl-3 pr-4 text-xs font-bold text-foreground shadow-sm backdrop-blur">
              <span aria-hidden="true" className="size-2 rounded-full bg-[#ff4b00]" />
              {t('about.heroBadge')}
            </p>
          </div>

          <dl className="hero-enter mt-10 grid grid-cols-2 gap-x-8 gap-y-8 lg:grid-cols-4" style={{ '--hero-delay': '340ms' } as CSSProperties}>
            <div>
              <dd className="text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl">
                {isLoading ? <Skeleton className="h-11 w-20" /> : <Counter value={stationCount} suffix="+" />}
              </dd>
              <dt className="mt-2 text-sm leading-6 text-muted-foreground">{t('about.statStations')}</dt>
            </div>
            <div>
              <dd className="text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl">
                {isLoading ? <Skeleton className="h-11 w-20" /> : <Counter value={cityCount} suffix="+" />}
              </dd>
              <dt className="mt-2 text-sm leading-6 text-muted-foreground">{t('about.statCities')}</dt>
            </div>
            <div>
              <dd className="text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl">
                <Counter value={20} suffix="+" />
              </dd>
              <dt className="mt-2 text-sm leading-6 text-muted-foreground">{t('about.statYears')}</dt>
            </div>
            <div>
              <dd className="text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl">
                <Counter value={5} />
              </dd>
              <dt className="mt-2 text-sm leading-6 text-muted-foreground">{t('about.statPayments')}</dt>
            </div>
          </dl>
        </div>
      </section>

      {/* 2 — Vision / Mission façon ref : grand titre à gauche, 2 textes à droite */}
      <section aria-labelledby="mission-title" className="bg-background">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-10 lg:px-14 lg:py-24">
          <div className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:gap-20">
            <Reveal>
              <h2 id="mission-title" className="max-w-md text-3xl font-extrabold leading-[1.08] tracking-tight text-foreground sm:text-4xl lg:text-[2.75rem]">
                {t('about.missionTitle')}
              </h2>
            </Reveal>
            <div>
              <Reveal>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-foreground">{t('about.visionLabel')}</p>
                <p className="mt-3 max-w-xl text-sm leading-7 text-muted-foreground sm:text-base">{t('about.visionText')}</p>
              </Reveal>
              <hr className="my-8 border-border" />
              <Reveal delay={80}>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-foreground">{t('about.missionLabel')}</p>
                <p className="mt-3 max-w-xl text-sm leading-7 text-muted-foreground sm:text-base">{t('about.missionStatement')}</p>
              </Reveal>
            </div>
          </div>
          
        </div>
      </section>

      {/* 3 — Avant / après (fond muet) */}
      <section aria-labelledby="problem-title" className="bg-muted/60">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <Reveal className="mb-10 max-w-2xl">
            <h2 id="problem-title" className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">{t('about.problemTitle')}</h2>
            <p className="mt-3 text-base leading-7 text-muted-foreground">{t('about.problemSubtitle')}</p>
          </Reveal>
          <div className="grid gap-4 lg:grid-cols-3 lg:gap-6">
            {PAIRS.map((pair, i) => (
              <Reveal key={pair.beforeKey} delay={i * 80} className="rounded-xl border border-border bg-background p-6 shadow-sm transition-all hover:-translate-y-1 hover:border-brand hover:shadow-md">
                <p className="flex items-start gap-2 text-sm text-muted-foreground">
                  <X className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span>
                    <span className="mb-0.5 block text-xs font-bold uppercase tracking-[0.12em]">{t('about.beforeLabel')}</span>
                    {t(pair.beforeKey)}
                  </span>
                </p>
                <ArrowRight className="text-brand my-3 size-4 rotate-90" aria-hidden="true" />
                <p className="flex items-start gap-2 text-sm font-bold">
                  <Check className="text-brand mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span>
                    <span className="text-brand mb-0.5 block text-xs font-bold uppercase tracking-[0.12em]">{t('about.afterLabel')}</span>
                    {t(pair.afterKey)}
                  </span>
                </p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 4 — Offres : timeline numérotée sur fond sombre, animée au scroll */}
      <section aria-labelledby="about-services-title" className="bg-foreground text-white">
        <a
          href="#about-engagements"
          className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-foreground"
        >
          {t('about.skipServices')}
        </a>
        <ServicesShowcase />
      </section>

      {/* 5 — Engagements avec preuves (fond muet) */}
      <section id="about-engagements" aria-labelledby="engagements-title" className="scroll-mt-20 bg-muted/60">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <Reveal className="mb-10 max-w-2xl">
            <h2 id="engagements-title" className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">{t('about.engTitle')}</h2>
            <p className="mt-3 text-base leading-7 text-muted-foreground">{t('about.engSubtitle')}</p>
          </Reveal>
          <div className="grid gap-4 sm:grid-cols-2 lg:gap-6">
            {ENGAGEMENTS.map((item, i) => (
              <Reveal key={item.titleKey} delay={(i % 2) * 80} className="rounded-xl border border-border bg-background p-6 shadow-sm transition-all hover:-translate-y-1 hover:border-brand hover:shadow-md">
                <h3 className="text-lg font-bold">{t(item.titleKey)}</h3>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">{t(item.textKey)}</p>
                <p className="mt-3 flex items-start gap-2 rounded-lg bg-accent px-3 py-2 text-sm font-semibold text-brand">
                  <Check className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  {t(item.proofKey, { count: cityCount })}
                </p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 6 — Sécurité : cartes photo émotionnelles (clair) */}
      <section aria-labelledby="sec-title" className="bg-background">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-10 lg:px-14 lg:py-24">
          <Reveal className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">{t('about.secEyebrow')}</p>
            <h2 id="sec-title" className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-foreground sm:text-4xl">{t('about.secTitle')}</h2>
            <p className="mt-3 text-base leading-7 text-muted-foreground">{t('about.secSubtitle')}</p>
          </Reveal>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            {SECURITY_POINTS.map((point, i) => {
              const Icon = point.icon
              return (
                <Reveal as="article" key={point.textKey} delay={Math.min(i * 80, 240)} className="group overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-all hover:-translate-y-1 hover:shadow-md">
                  <div className="relative h-44 overflow-hidden sm:h-48 lg:h-52">
                    <img
                      src={point.img}
                      alt={t(point.altKey)}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-foreground/30 via-transparent to-transparent" />
                    <span className="absolute bottom-0 left-5 flex mb-10 size-10 translate-y-1/2 items-center justify-center rounded-full bg-white text-brand shadow-md">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                  </div>
                  <p className="px-5 pb-5 pt-8 text-sm font-medium leading-6 text-foreground">{t(point.textKey)}</p>
                </Reveal>
              )
            })}
          </div>
          <Reveal delay={120}>
            <Link to={ROUTE_PATHS.contact} className="text-brand mt-8 inline-flex min-h-11 items-center gap-2 text-sm font-bold underline decoration-brand/30 underline-offset-4">
              {t('about.secDataLink')} <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Reveal>
        </div>
      </section>

      {/* 7 — FAQ (fond muet) */}
      <section aria-labelledby="about-faq-title" className="bg-muted/60">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
            <Reveal delay={120} variant="zoom" className="relative min-h-[380px] overflow-hidden rounded-2xl shadow-sm lg:min-h-full">
                       <img
                         src="https://images.pexels.com/photos/14437598/pexels-photo-14437598.jpeg?auto=compress&cs=tinysrgb&w=1260"
                         alt={t('home.imgContactAlt')}
                         loading="lazy"
                         className="absolute inset-0 h-full w-full object-cover"
                       />
                       <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                       <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
                         <h3 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">{t('contact.title')}</h3>
                         <p className="mt-2 max-w-md text-sm leading-6 text-white/80">{t('contact.subtitle')}</p>
                         <Button asChild variant="secondary" className="mt-5 min-h-11 rounded-md bg-[#ff4b00] px-6 font-semibold text-white hover:bg-[#e34200]">
                           <Link to={ROUTE_PATHS.contact}>{t('home.ctaContact')} <ArrowRight className="size-4" aria-hidden="true" /></Link>
                         </Button>
                       </div>
            </Reveal>
            <Reveal className="max-w-lg">
              <h2 id="about-faq-title" className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">{t('contact.faqTitle')}</h2>
              <div className="divide-y divide-border border-y border-border">
                {FAQ.map((faq, i) => (
                  <Reveal as="article" key={faq.qKey} delay={i * 60}>
                    <details className="group py-6">
                      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 font-bold [&::-webkit-details-marker]:hidden">
                        {t(faq.qKey)}
                        <ChevronDown className="size-4 shrink-0 text-brand transition-transform group-open:rotate-180" aria-hidden="true" />
                      </summary>
                      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{t(faq.aKey)}</p>
                      {faq.link && (
                        <Link to={faq.link.to} className="text-brand mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-bold underline decoration-brand/30 underline-offset-4">
                          {t(faq.link.labelKey)} <ArrowRight className="size-4" aria-hidden="true" />
                        </Link>
                      )}
                    </details>
                  </Reveal>
                ))}
              </div>
            </Reveal>
          </div>
        </div>
      </section>

     
    </div>
  )
}
