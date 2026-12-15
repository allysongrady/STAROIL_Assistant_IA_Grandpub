// Star Oil landing page: copy owned by the UX-writing spec,
// one concrete benefit per section, figures over adjectives.
import type { CSSProperties } from 'react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Gift,
  Map,
  MapPin,
  QrCode,
  Receipt,
  ShieldCheck,
  Smartphone,
  Ticket,
  Truck,
  User,
  Wallet,
} from 'lucide-react'
import { MAPBOX_TOKEN } from '@/config'
import { Reveal, ScrollScale } from '@/components/common'
import { StationsMapBlock } from '@/components/stations'
import { Swiper, SwiperSlide } from 'swiper/react'
import { A11y, Autoplay, Pagination } from 'swiper/modules'
import type { Swiper as SwiperInstance } from 'swiper'
import 'swiper/css'
import 'swiper/css/pagination'
import { EntrepriseArt, ParticulierArt } from '@/components/home'
import { Button } from '@/components/ui/button'
import { ROUTE_PATHS } from '@/routes/routes'
import { useReseauStations } from '@/services/queries'
import { cn } from '@/lib/utils'

const HERO_IMAGE = 'https://images.pexels.com/photos/11876186/pexels-photo-11876186.jpeg?auto=compress&cs=tinysrgb&w=2400'

const PARCOURS = [
  {
    id: 'particulier',
    icon: User,
    art: ParticulierArt,
    titleKey: 'home.cardParticulierTitle',
    promiseKey: 'home.cardParticulierPromise',
    benefitsKeys: ['home.cardParticulierB1', 'home.cardParticulierB2', 'home.cardParticulierB3'],
    ctaKey: 'home.cardParticulierCta',
    typeParam: 'particulier',
    gradient: 'from-[#f4ecff] via-[#f9f5ff] to-white',
    accent: 'bg-[#5b1a92]',
    accentSoft: 'bg-[#efe5ff]',
    ring: 'ring-[#e9dafd]',
  },
  {
    id: 'entreprise',
    icon: Truck,
    art: EntrepriseArt,
    titleKey: 'home.cardEntrepriseTitle',
    promiseKey: 'home.cardEntreprisePromise',
    benefitsKeys: ['home.cardEntrepriseB1', 'home.cardEntrepriseB2', 'home.cardEntrepriseB3'],
    ctaKey: 'home.cardEntrepriseCta',
    typeParam: 'entreprise',
    gradient: 'from-[#fff1eb] via-[#fff7f3] to-white',
    accent: 'bg-[#ff4b00]',
    accentSoft: 'bg-[#ffe8dd]',
    ring: 'ring-[#ffd7c7]',
  },
] as const

const PAYMENT_MEANS = [
  { icon: CreditCard, labelKey: 'payment.carte', detailKey: 'home.payCardDetail', image: 'https://images.pexels.com/photos/8475146/pexels-photo-8475146.jpeg?auto=compress&cs=tinysrgb&w=1260', altKey: 'home.imgCardAlt' },
  { icon: Smartphone, labelKey: 'home.payMobile', detailKey: 'home.payMobileDetail', image: 'https://images.pexels.com/photos/39916918/pexels-photo-39916918.jpeg?auto=compress&cs=tinysrgb&w=1260', altKey: 'home.imgMobileAlt' },
  { icon: Ticket, labelKey: 'payment.ticket', detailKey: 'home.payTicketDetail', image: 'https://images.pexels.com/photos/8475148/pexels-photo-8475148.jpeg?auto=compress&cs=tinysrgb&w=1260', altKey: 'home.imgPaymentAlt' },
  { icon: QrCode, labelKey: 'home.payQr', detailKey: 'home.payQrDetail', image: 'https://images.pexels.com/photos/8476590/pexels-photo-8476590.jpeg?auto=compress&cs=tinysrgb&w=1260', altKey: 'home.imgQrAlt' },
] as const

const ADVANTAGES = [
  { icon: MapPin, titleKey: 'home.advFind', descKey: 'home.advFindDesc', image: 'https://images.pexels.com/photos/37043840/pexels-photo-37043840.jpeg?auto=compress&cs=tinysrgb&w=1260', altKey: 'home.imgFindAlt' },
  { icon: Wallet, titleKey: 'home.advPay', descKey: 'home.advPayDesc', image: 'https://images.pexels.com/photos/4199524/pexels-photo-4199524.jpeg?auto=compress&cs=tinysrgb&w=1260', altKey: 'home.imgPayAlt' },
  { icon: Gift, titleKey: 'home.advPoints', descKey: 'home.advPointsDesc', image: 'https://images.pexels.com/photos/6773517/pexels-photo-6773517.jpeg?auto=compress&cs=tinysrgb&w=1260', altKey: 'home.imgPointsAlt' },
  { icon: Receipt, titleKey: 'home.advReceipts', descKey: 'home.advReceiptsDesc', image: 'https://images.pexels.com/photos/14647295/pexels-photo-14647295.jpeg?auto=compress&cs=tinysrgb&w=1260', altKey: 'home.imgReceiptsAlt' },
] as const

function AdvantagesCarousel() {
  const { t } = useTranslation()
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const timer = useRef<number | null>(null)
  const count = ADVANTAGES.length

  useEffect(() => {
    if (paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    timer.current = window.setTimeout(() => setIndex((i) => (i + 1) % count), 6000)
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    }
  }, [index, paused, count])

  const go = (next: number) => setIndex((next + count) % count)
  const adv = ADVANTAGES[index]
  const Icon = adv.icon

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={t('home.advTitle')}
      className="grid items-center gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div aria-live="polite" className="max-w-lg">
        <span className="text-brand text-xs font-bold uppercase tracking-[0.14em]">
          {String(index + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
        </span>
        <span className="mt-4 flex size-11 items-center justify-center rounded-full bg-accent text-brand">
          <Icon className="size-5" aria-hidden="true" />
        </span>
        <h3 key={adv.titleKey} className="hero-enter mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
          {t(adv.titleKey)}
        </h3>
        <p key={adv.descKey} className="hero-enter mt-2 text-base leading-7 text-muted-foreground" style={{ '--hero-delay': '90ms' } as CSSProperties}>
          {t(adv.descKey)}
        </p>
        <div className="mt-6 flex items-center gap-3">
          <button
            type="button"
            onClick={() => go(index - 1)}
            aria-label={t('home.carouselPrev')}
            className="flex size-11 items-center justify-center rounded-full border border-border transition-colors hover:border-brand hover:text-brand"
          >
            <ChevronLeft className="size-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => go(index + 1)}
            aria-label={t('home.carouselNext')}
            className="flex size-11 items-center justify-center rounded-full border border-border transition-colors hover:border-brand hover:text-brand"
          >
            <ChevronRight className="size-5" aria-hidden="true" />
          </button>
          <div className="ml-2 flex items-center gap-2">
            {ADVANTAGES.map((a, i) => (
              <button
                key={a.titleKey}
                type="button"
                aria-label={t(a.titleKey)}
                aria-current={i === index}
                onClick={() => go(i)}
                className={i === index ? 'h-2 w-8 rounded-full bg-brand' : 'size-2 rounded-full bg-border transition-colors hover:bg-brand/50'}
              />
            ))}
          </div>
        </div>
      </div>
      <div className="relative min-h-[280px] overflow-hidden rounded-2xl shadow-sm sm:min-h-[360px] lg:min-h-[420px]">
        {ADVANTAGES.map((a, i) => (
          <div
            key={a.titleKey}
            aria-hidden={i !== index}
            className="absolute inset-0 transition-[opacity,transform] duration-500"
            style={{ opacity: i === index ? 1 : 0, transform: i === index ? 'scale(1)' : 'scale(1.04)', pointerEvents: i === index ? undefined : 'none' }}
          >
            <img src={a.image} alt={i === index ? t(a.altKey) : ''} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
            <p className="absolute inset-x-0 bottom-0 p-6 text-lg font-bold text-white">{i === index ? t(a.titleKey) : ''}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

export function HomePage() {
  const { t } = useTranslation()
  const {
    data: stations,
    isLoading,
    isError,
    refetch,
  } = useReseauStations()
  const cities = useMemo(
    () => Array.from(new Set((stations ?? []).map((s) => s.city))),
    [stations],
  )
  const [selectedStationId, setSelectedStationId] = useState<string>()
  const [isMobileCarousel, setIsMobileCarousel] = useState(false)
  const [mobileSlide, setMobileSlide] = useState(0)

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 1023px)')
    const updateLayout = () => {
      const next = mediaQuery.matches
      setIsMobileCarousel(next)
      if (!next) {
        setMobileSlide(0)
      }
    }

    updateLayout()
    mediaQuery.addEventListener('change', updateLayout)
    return () => mediaQuery.removeEventListener('change', updateLayout)
  }, [])

  const swiperRef = useRef<SwiperInstance | null>(null)
  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const visibleParcours = isMobileCarousel ? [PARCOURS[mobileSlide]] : PARCOURS

  return (
    <div className="overflow-x-clip">
      {/* 1 — Hero : bénéfice concret + preuves chiffrées */}
      <section className="bg-secondary pb-1">
        <div className="relative isolate min-h-[580px] overflow-hidden bg-foreground sm:min-h-[640px] lg:min-h-[690px]">
          <img
            src={HERO_IMAGE}
            alt={t('home.heroImageAlt')}
            width={2400}
            height={1600}
            fetchPriority="high"
            className="hero-image-kenburns absolute inset-0 h-full w-full object-cover object-[52%_52%]"
            style={{ width: '100%', height: '100%' }}
          />
          <div aria-hidden="true" className="hero-image-overlay absolute inset-0" />
          <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 bg-[#ff4b00]" />

          <div className="relative z-10 mx-auto flex min-h-[580px] max-w-7xl flex-col justify-between px-5 py-10 text-white sm:min-h-[640px] sm:px-10 sm:py-12 lg:min-h-[690px] lg:px-14 lg:py-14">
            <div className="flex items-start justify-between gap-4">
              <p className="hero-enter text-sm font-medium tracking-[0.16em] text-white/80" style={{ '--hero-delay': '0ms' } as CSSProperties}>
                {t('home.heroEyebrow')}
              </p>
              <a
                href="#parcours"
                aria-label={t('home.scrollNextLabel')}
                className="scroll-cue hidden size-11 items-center justify-center rounded-full border border-white/30 bg-white/10 text-white backdrop-blur transition-colors hover:bg-white/20 sm:inline-flex"
              >
                <ChevronDown className="size-5" aria-hidden="true" />
              </a>
            </div>
            <div className="max-w-3xl py-12">
              <h1 className="hero-enter max-w-3xl text-5xl font-extrabold leading-[0.98] tracking-tight sm:text-6xl lg:text-7xl" style={{ '--hero-delay': '90ms' } as CSSProperties}>
                {t('home.heroTitle')}
              </h1>
              <p className="hero-enter mt-6 max-w-xl text-base leading-7 text-white/80 sm:text-lg sm:leading-8" style={{ '--hero-delay': '180ms' } as CSSProperties}>
                {t('home.heroSubtitle')}
              </p>
              <div className="hero-enter mt-8 flex flex-wrap items-center gap-3" style={{ '--hero-delay': '270ms' } as CSSProperties}>
                <Button
                  asChild
                  variant="secondary"
                  className="min-h-12 rounded-md bg-[#ff4b00] px-6 text-base font-medium text-white transition-colors hover:bg-[#e34200]"
                >
                  <Link to={ROUTE_PATHS.stations}>
                    {t('home.ctaStations')}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="min-h-12 rounded-md border-white/45 bg-white/5 px-6 text-base font-medium text-white hover:bg-white/15 hover:text-white"
                >
                  <Link to={`${ROUTE_PATHS.auth.register}`}>{t('home.heroCtaRegister')}</Link>
                </Button>
              </div>
            </div>
            <ul className="hero-enter flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/20 pt-5 text-sm text-white/75" style={{ '--hero-delay': '360ms' } as CSSProperties}>
              <li className="inline-flex items-center gap-2">
                <MapPin className="size-4 text-[#ff4b00]" aria-hidden="true" />
                {isLoading
                  ? t('home.reseauLoading')
                  : t('home.heroReassuranceStations', { count: stations?.length ?? 0, cities: cities.length })}
              </li>
              <li className="inline-flex items-center gap-2">
                <Wallet className="size-4 text-[#ff4b00]" aria-hidden="true" />
                {t('home.heroReassurancePayment')}
              </li>
              <li className="inline-flex items-center gap-2">
                <ShieldCheck className="size-4 text-[#ff4b00]" aria-hidden="true" />
                {t('home.heroReassuranceSecurity')}
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* 2 — Parcours : grille de fond pour tenir l'œil, choix en 2 cartes */}
      <section id="parcours" aria-labelledby="parcours-title" className="relative scroll-mt-4 overflow-hidden bg-background">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-[size:40px_40px] opacity-60 [mask-image:radial-gradient(ellipse_70%_80%_at_50%_40%,black_20%,transparent_75%)]"
        />
        <div aria-hidden="true" className="absolute -left-32 top-1/4 size-96 rounded-3xl bg-brand/10 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <Reveal className="mb-10 max-w-2xl">
            <h2 id="parcours-title" className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
              {t('home.parcoursTitle')}
            </h2>
            <p className="mt-4 text-base leading-7 text-muted-foreground sm:text-lg">
              Découvrez l&apos;espace qui vous correspond.
            </p>
          </Reveal>

          <div className="relative mx-auto max-w-6xl">
            {isMobileCarousel ? (
              <div className="space-y-4">
                <div className="overflow-hidden rounded-2xl">
                  {visibleParcours.map((parcours, i) => {
                    const Icon = parcours.icon
                    const Art = parcours.art

                    return (
                      <Reveal
                        key={parcours.id}
                        delay={i === 1 ? 120 : 0}
                        variant="scale"
                        className={cn(
                          'group relative flex min-h-[560px] flex-col overflow-hidden rounded-2xl border border-[#e9e0f2] bg-white p-0 shadow-[0_18px_44px_rgba(91,26,146,0.08)] transition-all duration-300 ease-out',
                          i === 0 && 'block',
                        )}
                      >
                        <div className={cn('parcours-card-visual relative overflow-hidden border-b border-[#f1ebf8] bg-gradient-to-br', parcours.gradient)}>
                          <div className="pointer-events-none absolute inset-x-10 top-7 h-24 rounded-2xl bg-white/40 blur-3xl" />
                          <div className="relative flex h-[240px] items-end justify-center px-5 pb-6 pt-6 sm:h-[260px]">
                            <div className="parcours-card-illustration w-full max-w-[420px] transition-transform duration-500 group-hover:scale-[1.03]">
                              <Art />
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-1 flex-col px-6 pb-6 pt-7 sm:px-8 sm:pb-8">
                          <span className={cn('mb-6 flex size-11 items-center justify-center rounded-2xl text-white shadow-sm ring-4', parcours.accent, parcours.ring)}>
                            <Icon className="size-5" aria-hidden="true" />
                          </span>

                          <div>
                            <h3 className="text-[1.7rem] font-extrabold leading-tight tracking-[-0.04em] text-foreground">
                              {t(parcours.titleKey)}
                            </h3>
                            <p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground sm:text-[0.96rem]">
                              {t(parcours.promiseKey)}
                            </p>
                          </div>

                          <ul className="mt-7 space-y-3 border-t border-[#f0eaf7] pt-5">
                            {parcours.benefitsKeys.map((key) => (
                              <li key={key} className="flex items-start gap-3 text-sm font-medium text-foreground/90">
                                <span className={cn('mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md text-white', parcours.accent)}>
                                  <Check className="size-3" aria-hidden="true" />
                                </span>
                                <span>{t(key)}</span>
                              </li>
                            ))}
                          </ul>

                          <Link
                            to={`${ROUTE_PATHS.auth.register}?type=${parcours.typeParam}`}
                            className="group mt-auto inline-flex items-center gap-2 pt-6 text-sm font-bold text-brand transition-transform duration-300 hover:text-brand/90"
                          >
                            <span>{t(parcours.ctaKey)}</span>
                            <span className="inline-flex items-center justify-center rounded-lg bg-brand/10 p-1.5 transition-transform duration-300 group-hover:translate-x-1">
                              <ArrowRight className="size-4" aria-hidden="true" />
                            </span>
                          </Link>
                        </div>
                      </Reveal>
                    )
                  })}
                </div>

                <div className="flex items-center justify-center gap-2 pt-2">
                  {PARCOURS.map((parcours, index) => (
                    <button
                      key={parcours.id}
                      type="button"
                      onClick={() => setMobileSlide(index)}
                      aria-label={`Voir ${t(parcours.titleKey)}`}
                      className={cn(
                        'h-2.5 rounded-md transition-all duration-300',
                        mobileSlide === index ? 'w-8 bg-[#5b1a92]' : 'w-2.5 bg-[#d8c6ee]',
                      )}
                    />
                  ))}
                </div>
              </div>
            ) : (
              <div className="grid gap-5 lg:grid-cols-2 lg:items-end lg:gap-8">
                {PARCOURS.map((parcours, i) => {
                  const Icon = parcours.icon
                  const Art = parcours.art

                  return (
                    <Reveal
                      key={parcours.id}
                      delay={i === 1 ? 120 : 0}
                      variant="scale"
                      className={cn(
                        'group relative flex min-h-[560px] flex-col overflow-hidden rounded-2xl border border-[#e9e0f2] bg-white p-0 shadow-[0_18px_44px_rgba(91,26,146,0.08)] transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-[0_26px_60px_rgba(91,26,146,0.12)]',
                        i === 1 && 'lg:translate-y-6',
                      )}
                    >
                  <div className={cn('parcours-card-visual relative overflow-hidden border-b border-[#f1ebf8] bg-gradient-to-br', parcours.gradient)}>
                    <div className="pointer-events-none absolute inset-x-10 top-7 h-24 rounded-2xl bg-white/40 blur-3xl" />
                    <div className="relative flex h-[240px] items-end justify-center px-5 pb-6 pt-6 sm:h-[260px]">
                      <div className="parcours-card-illustration w-full max-w-[420px] transition-transform duration-500 group-hover:scale-[1.03]">
                        <Art />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col px-6 pb-6 pt-7 sm:px-8 sm:pb-8">
                    <span className={cn('mb-6 flex size-11 items-center justify-center rounded-2xl text-white shadow-sm ring-4', parcours.accent, parcours.ring)}>
                      <Icon className="size-5" aria-hidden="true" />
                    </span>

                    <div>
                      <h3 className="text-[1.7rem] font-extrabold leading-tight tracking-[-0.04em] text-foreground">
                        {t(parcours.titleKey)}
                      </h3>
                      <p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground sm:text-[0.96rem]">
                        {t(parcours.promiseKey)}
                      </p>
                    </div>

                    <ul className="mt-7 space-y-3 border-t border-[#f0eaf7] pt-5">
                      {parcours.benefitsKeys.map((key) => (
                        <li key={key} className="flex items-start gap-3 text-sm font-medium text-foreground/90">
                          <span className={cn('mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md text-white', parcours.accent)}>
                            <Check className="size-3" aria-hidden="true" />
                          </span>
                          <span>{t(key)}</span>
                        </li>
                      ))}
                    </ul>

                    <Link
                      to={`${ROUTE_PATHS.auth.register}?type=${parcours.typeParam}`}
                      className="group mt-auto inline-flex items-center gap-2 pt-6 text-sm font-bold text-brand transition-transform duration-300 hover:text-brand/90"
                    >
                      <span>{t(parcours.ctaKey)}</span>
                      <span className="inline-flex items-center justify-center rounded-lg bg-brand/10 p-1.5 transition-transform duration-300 group-hover:translate-x-1">
                        <ArrowRight className="size-4" aria-hidden="true" />
                      </span>
                    </Link>
                  </div>
                </Reveal>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3 — Réseau : carte plein-bleed aérée + pastille d'info fine */}
      <section aria-labelledby="stations-heading" className="bg-muted/60">
        <div className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8 lg:pt-24">
          <Reveal className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <h2 id="stations-heading" className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">{t('home.reseauTitle')}</h2>
              <p className="mt-3 text-base leading-7 text-muted-foreground">{t('home.reseauSubtitle')}</p>
            </div>
            <Link to={ROUTE_PATHS.stations} className="text-brand inline-flex min-h-11 shrink-0 items-center gap-2 text-sm font-bold underline decoration-brand/30 underline-offset-4">
              {t('home.allStations')} <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Reveal>

          <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8 lg:pb-24">
            <ScrollScale>
              {MAPBOX_TOKEN ? (
                <StationsMapBlock
                  stations={stations ?? []}
                  totalCount={stations?.length ?? 0}
                  selectedId={selectedStationId}
                  onSelect={setSelectedStationId}
                  mapAriaLabel={t('home.mapAriaLabel')}
                  detailsHref={ROUTE_PATHS.stations}
                  isLoading={isLoading}
                  isError={isError}
                  onRetry={() => void refetch()}
                />
              ) : (
                <div className="relative flex scroll-scale-map flex-col justify-between overflow-hidden rounded-2xl bg-navy p-7 text-white sm:p-10">
                  <div aria-hidden="true" className="absolute -right-24 -top-24 size-72 rounded-3xl border border-white/15" />
                  <div aria-hidden="true" className="absolute -right-8 -top-8 size-40 rounded-2xl border border-white/10" />
                  <div className="relative">
                    <Map className="size-6 text-[#ff4b00]" aria-hidden="true" />
                    <p className="mt-6 max-w-md text-3xl font-bold leading-tight sm:text-4xl">{t('home.mapFallbackTitle')}</p>
                    <p className="mt-3 max-w-md text-sm leading-6 text-white/75">{t('home.mapFallbackDescription')}</p>
                  </div>
                  <div className="relative">
                    <Button asChild variant="secondary" className="min-h-11 rounded-md bg-[#ff4b00] px-5 font-medium text-white hover:bg-[#e34200]">
                      <Link to={ROUTE_PATHS.stations}>{t('home.allStations')} <ArrowRight className="size-4" aria-hidden="true" /></Link>
                    </Button>
                  </div>
                </div>
              )}
            </ScrollScale>
          </div>
        </div>

      </section>

      {/* 4+5 — Paiement & Avantages : une seule grille continue */}
      <div className="relative bg-gradient-to-b from-muted/60 via-background to-background">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(to_right,color-mix(in_srgb,var(--brand)_14%,transparent)_1px,transparent_1px),linear-gradient(to_bottom,color-mix(in_srgb,var(--brand)_14%,transparent)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(ellipse_70%_90%_at_50%_50%,black_25%,transparent_78%)] dark:opacity-70"
        />
      {/* 4 — Paiement : croix de 4 visuels, titre centré */}
      <section aria-labelledby="payment-heading" className="relative overflow-hidden">
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <Reveal className="mx-auto mb-10 max-w-2xl text-center">
            <h2 id="payment-heading" className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">{t('home.payTitle')}</h2>
            <p className="mt-3 text-base leading-7 text-muted-foreground">{t('home.paySubtitle')}</p>
          </Reveal>
          <div className="relative">
            <Swiper
              modules={[Autoplay, Pagination, A11y]}
              onSwiper={(instance) => {
                swiperRef.current = instance
              }}
              slidesPerView={1}
              spaceBetween={16}
              loop
              autoplay={
                reducedMotion
                  ? false
                  : { delay: 5000, disableOnInteraction: false, pauseOnMouseEnter: true }
              }
              pagination={{ clickable: true, el: '.pay-pagination' }}
              breakpoints={{
                640: { slidesPerView: 2 },
                1024: { slidesPerView: 3 },
              }}
              className="pay-swiper pb-12"
            >
              {PAYMENT_MEANS.map((means) => {
                const Icon = means.icon
                return (
                  <SwiperSlide key={means.detailKey} className="h-auto">
                    <article className="group relative h-72 overflow-hidden rounded-2xl shadow-sm lg:h-80">
                      <img
                        src={means.image}
                        alt={t(means.altKey)}
                        loading="lazy"
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
                      <span className="absolute left-4 top-4 flex size-10 items-center justify-center rounded-full border border-white/30 bg-white/10 text-white backdrop-blur">
                        <Icon className="size-4" aria-hidden="true" />
                      </span>
                      <div className="absolute inset-x-0 bottom-0 p-5">
                        <h3 className="font-bold text-white">{t(means.labelKey)}</h3>
                        <p className="mt-1 text-sm leading-6 text-white/80">{t(means.detailKey)}</p>
                      </div>
                    </article>
                  </SwiperSlide>
                )
              })}
            </Swiper>
            <div className="mt-2 flex items-center justify-between gap-3">
              <div className="pay-pagination flex items-center gap-2" />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => swiperRef.current?.slidePrev()}
                  aria-label={t('home.carouselPrev')}
                  className="flex size-11 items-center justify-center rounded-full border border-border transition-colors hover:border-brand hover:text-brand"
                >
                  <ChevronLeft className="size-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => swiperRef.current?.slideNext()}
                  aria-label={t('home.carouselNext')}
                  className="flex size-11 items-center justify-center rounded-full border border-border transition-colors hover:border-brand hover:text-brand"
                >
                  <ChevronRight className="size-5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
          <Reveal delay={120} className="mt-8 flex justify-center">
            <p className="inline-flex max-w-xl items-start gap-2 rounded-xl border border-border bg-card px-4 py-3 text-center text-sm leading-6 text-muted-foreground">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
              <span>{t('home.paySecurityNote')}</span>
            </p>
          </Reveal>
        </div>
      </section>

      {/* 5 — Avantages : carrousel éditorial, texte à gauche, images à droite */}
      <section aria-labelledby="avantages-heading" className="relative overflow-hidden">
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <Reveal className="mb-10 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <h2 id="avantages-heading" className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">{t('home.advTitle')}</h2>
              <p className="mt-3 text-base leading-7 text-muted-foreground">{t('home.advSubtitle')}</p>
            </div>
            <Link to={ROUTE_PATHS.offres} className="text-brand inline-flex min-h-11 shrink-0 items-center gap-2 text-sm font-bold underline decoration-brand/30 underline-offset-4">
              {t('home.advCta')} <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Reveal>
          <Reveal variant="blur">
            <AdvantagesCarousel />
          </Reveal>
        </div>
      </section>
      </div>

      {/* 6 — FAQ + contact : carte photo avec texte en overlay */}
      <section aria-labelledby="home-faq-title" className="bg-background">
        <div className="mx-auto grid max-w-7xl items-stretch gap-8 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:gap-12 lg:px-8 lg:py-24">
          <Reveal>
            <h2 id="home-faq-title" className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">{t('contact.faqTitle')}</h2>
            <div className="mt-6 divide-y divide-border border-y border-border">
              {['faq1', 'faq2', 'faq3', 'faq4'].map((faq) => (
                <details key={faq} className="group py-5">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 font-bold [&::-webkit-details-marker]:hidden">
                    {t(`contact.${faq}Q`)}
                    <ChevronDown className="size-4 shrink-0 text-brand transition-transform group-open:rotate-180" aria-hidden="true" />
                  </summary>
                  <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">{t(`contact.${faq}A`)}</p>
                </details>
              ))}
            </div>
          </Reveal>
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
        </div>
      </section>
    </div>
  )
}
