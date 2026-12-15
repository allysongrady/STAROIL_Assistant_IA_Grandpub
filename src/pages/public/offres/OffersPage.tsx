// Merged offers page: former Products + Services experiences in one place.
// Framed editorial navy hero with audience anchors, offers per audience,
// detailed service sections (all content visible — no hidden tabs),
// comparison table and navy final CTA.
import type { CSSProperties } from 'react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Building2,
  Check,
  Minus,
  User,
} from 'lucide-react'

import { ReusableTable, type ReusableTableColumn } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { Reveal } from '@/components/common'
import { ROUTE_PATHS } from '@/routes/routes'
import { useStations } from '@/services/queries'
import { cn } from '@/lib/utils'

const HERO_IMAGE =
  'https://images.pexels.com/photos/11876186/pexels-photo-11876186.jpeg?auto=compress&cs=tinysrgb&w=1260'

const FEATURES = ['cards', 'tickets', 'mobile', 'loyalty', 'reports', 'multiStation'] as const

// --- Parcours en 4 temps : segment → produit → fonctionnement → action ---
type Segment = 'particulier' | 'entreprise'

const SEGMENTS = [
  { value: 'particulier', icon: User, labelKey: 'offers.individual' },
  { value: 'entreprise', icon: Building2, labelKey: 'offers.company' },
] as const

interface ProductCardDef {
  titleKey: string
  descKey: string
  badgeKey?: string
  img: string
  altKey: string
}

const pexels = (id: string, w: number) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${w}`

const PRODUCT_CARDS: Record<Segment, ProductCardDef[]> = {
  particulier: [
    {
      titleKey: 'services.cardsTitle',
      descKey: 'services.cardsDescription',
      badgeKey: 'offers.badgePopular',
      img: pexels('8475146', 800),
      altKey: 'about.imgPayAlt',
    },
    {
      titleKey: 'services.ticketsTitle',
      descKey: 'services.ticketsDescription',
      img: pexels('8475148', 800),
      altKey: 'home.imgPaymentAlt',
    },
    {
      titleKey: 'services.mobileTitle',
      descKey: 'services.mobileDescription',
      img: pexels('4199524', 800),
      altKey: 'home.imgPayAlt',
    },
  ],
  entreprise: [
    {
      titleKey: 'services.cardsTitle',
      descKey: 'products.entreprise1',
      badgeKey: 'offers.badgeFleet',
      img: pexels('12203738', 800),
      altKey: 'home.imgFindAlt',
    },
    {
      titleKey: 'offers.entCard2Title',
      descKey: 'offers.entCard2Desc',
      img: pexels('8476590', 800),
      altKey: 'about.imgLoyAlt',
    },
    {
      titleKey: 'offers.entCard3Title',
      descKey: 'offers.entCard3Desc',
      img: pexels('6406691', 800),
      altKey: 'home.imgReceiptsAlt',
    },
  ],
}

interface HowStepDef {
  titleKey: string
  descKey: string
  img: string
  altKey: string
}

const HOW_STEPS: Record<Segment, HowStepDef[]> = {
  particulier: [
    { titleKey: 'offers.step1Title', descKey: 'offers.step1DescPart', img: pexels('39916918', 800), altKey: 'about.imgFleetAlt' },
    { titleKey: 'offers.step2Title', descKey: 'offers.step2DescPart', img: pexels('14437598', 800), altKey: 'home.imgContactAlt' },
    { titleKey: 'offers.step3Title', descKey: 'offers.step3DescPart', img: pexels('32060575', 800), altKey: 'about.imgNetworkAlt' },
  ],
  entreprise: [
    { titleKey: 'offers.step1Title', descKey: 'offers.step1DescEnt', img: pexels('39916918', 800), altKey: 'about.imgFleetAlt' },
    { titleKey: 'offers.step2Title', descKey: 'offers.step2DescEnt', img: pexels('14437598', 800), altKey: 'home.imgContactAlt' },
    { titleKey: 'offers.step3Title', descKey: 'offers.step3DescEnt', img: pexels('32060575', 800), altKey: 'about.imgNetworkAlt' },
  ],
}

const LOYALTY_IMG = {
  img: pexels('39916918', 400),
  altKey: 'about.imgFleetAlt',
}

const SEGMENT_CTA = {
  particulier: { ctaKey: 'offers.ctaCreatePart', to: ROUTE_PATHS.auth.register },
  entreprise: { ctaKey: 'offers.ctaQuoteEnt', to: ROUTE_PATHS.contact },
} as const

/** Toggle segmenté Particulier / Entreprise : grand, contrasté, clavier (tablist + flèches). */
function SegmentToggle({
  segment,
  onChange,
  label,
}: {
  segment: Segment
  onChange: (segment: Segment) => void
  label: string
}) {
  const { t } = useTranslation()
  const refs = useRef<Array<HTMLButtonElement | null>>([])

  const select = (index: number) => {
    const next = SEGMENTS[index]
    onChange(next.value)
    refs.current[index]?.focus()
  }

  const handleKeyDown = (event: React.KeyboardEvent, index: number) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      select((index + 1) % SEGMENTS.length)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      select((index - 1 + SEGMENTS.length) % SEGMENTS.length)
    } else if (event.key === 'Home') {
      event.preventDefault()
      select(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      select(SEGMENTS.length - 1)
    }
  }

  return (
    <div
      role="tablist"
      aria-label={label}
      className="grid grid-cols-2 gap-1.5 rounded-2xl bg-muted p-1.5 sm:mx-auto sm:w-full sm:max-w-xl"
    >
      {SEGMENTS.map((item, index) => {
        const Icon = item.icon
        const active = segment === item.value
        return (
          <button
            key={item.value}
            ref={(el) => {
              refs.current[index] = el
            }}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(item.value)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={cn(
              'inline-flex min-h-14 items-center justify-center gap-2.5 rounded-xl px-4 text-base font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2',
              active
                ? 'bg-brand text-white shadow-md'
                : 'text-muted-foreground hover:bg-background/70 hover:text-foreground',
            )}
          >
            <Icon className="size-5" aria-hidden="true" />
            {t(item.labelKey)}
          </button>
        )
      })}
    </div>
  )
}

function CompareValue({ value }: { value: string }) {
  if (value === '✓') {
    return (
      <span className="inline-flex size-6 items-center justify-center rounded-full bg-accent text-brand">
        <Check className="size-3.5" aria-hidden="true" />
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 text-muted-foreground">
      <Minus className="size-4" aria-hidden="true" />
      <span className="sr-only">Non inclus</span>
    </span>
  )
}

interface CompareRow {
  feature: (typeof FEATURES)[number]
}

const COMPARE_ROWS: CompareRow[] = FEATURES.map((feature) => ({ feature }))

export function OffersPage() {
  const { t, i18n } = useTranslation()
  const { data: stations } = useStations()
  const en = i18n.language === 'en'
  const [segment, setSegment] = useState<Segment>('particulier')
  const segmentCta = SEGMENT_CTA[segment]

  const compareColumns: ReusableTableColumn<CompareRow>[] = [
    {
      key: 'feature',
      header: t('products.feature'),
      render: (row) => <span className="font-medium">{t(`products.f${row.feature}`)}</span>,
    },
    {
      key: 'card',
      header: t('products.colCard'),
      className: 'text-center',
      render: (row) => <CompareValue value={t(`products.card${row.feature}`)} />,
    },
    {
      key: 'ticket',
      header: t('products.colTicket'),
      className: 'text-center',
      render: (row) => <CompareValue value={t(`products.ticket${row.feature}`)} />,
    },
    {
      key: 'mobile',
      header: t('products.colMobile'),
      className: 'text-center',
      render: (row) => <CompareValue value={t(`products.mobile${row.feature}`)} />,
    },
  ]

  return (
    <div className="overflow-x-clip">
      {/* 1 — Hero clair façon "Current Deals" : eyebrow, titre géant, chiffres, visuel + badge */}
      <section className="overflow-hidden bg-muted/60">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-12 sm:px-10 sm:py-16 lg:grid-cols-2 lg:gap-14 lg:px-14 lg:py-20">
          <div>
            <p className="hero-enter text-xs font-bold uppercase tracking-[0.22em] text-[#ff4b00]" style={{ '--hero-delay': '0ms' } as CSSProperties}>
              {t('navigation.offers')}
            </p>
            <h1 className="hero-enter mt-4 text-6xl font-black uppercase italic leading-[0.95] tracking-tight text-foreground sm:text-7xl xl:text-8xl" style={{ '--hero-delay': '90ms' } as CSSProperties}>
              {t('products.offersEyebrow')}
            </h1>
            <p className="hero-enter mt-6 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8" style={{ '--hero-delay': '180ms' } as CSSProperties}>
              {t('offers.subtitle')}
            </p>
            <dl className="hero-enter mt-8 flex flex-wrap gap-x-10 gap-y-6" style={{ '--hero-delay': '260ms' } as CSSProperties}>
              <div>
                <dd className="text-4xl font-black tabular-nums tracking-tight text-foreground sm:text-5xl">
                  20+
                </dd>
                <dt className="mt-1 text-[11px] font-bold uppercase tracking-[0.18em]  text-muted-foreground">
                  {en ? 'Years' : 'Ans'}
                </dt>
              </div>
              <div>
                <dd className="text-4xl font-black tabular-nums tracking-tight text-foreground sm:text-5xl">
                  {stations?.length ?? '–'}
                </dd>
                <dt className="mt-1 text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                  Stations
                </dt>
              </div>
              <div>
                <dd className="text-4xl font-black tabular-nums tracking-tight text-foreground sm:text-5xl">
                  5
                </dd>
                <dt className="mt-1 text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                  {en ? 'Payments' : 'Paiements'}
                </dt>
              </div>
            </dl>
            <div className="hero-enter mt-8 flex flex-wrap items-center gap-3" style={{ '--hero-delay': '340ms' } as CSSProperties}>
              <Button asChild variant="secondary" className="min-h-12 rounded-md bg-[#ff4b00] px-6 text-base font-medium text-white hover:bg-[#e34200]">
                <Link to={ROUTE_PATHS.auth.register}>
                  {t('offers.register')}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline" className="min-h-12 rounded-md px-6 text-base font-medium">
                <Link to={ROUTE_PATHS.contact}>{t('offers.contact')}</Link>
              </Button>
            </div>
          </div>

          <div className="hero-enter relative" style={{ '--hero-delay': '200ms' } as CSSProperties}>
            <img
              src={HERO_IMAGE}
              alt={t('home.imgFindAlt')}
              loading="eager"
              className="hero-image-kenburns h-[320px] w-full rounded-2xl object-cover shadow-sm sm:h-[420px] lg:h-[520px]"
            />
            <p className="absolute -left-3 top-10 inline-flex items-center gap-2.5 rounded-full bg-background py-2 pl-2.5 pr-4 shadow-lg ring-1 ring-border sm:-left-6">
              <span className="flex size-7 items-center justify-center rounded-full bg-green-600">
                <Check className="size-4 text-white" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-xs font-bold leading-tight text-foreground">
                  {en ? 'Payment confirmed' : 'Paiement confirmé'}
                </span>
                <span className="block text-[11px] leading-tight text-muted-foreground">
                  Carte •••• 4521
                </span>
              </span>
            </p>
          </div>
        </div>
      </section>

      {/* 2 — Parcours : segment (seul sélecteur) puis 3 produits */}
      <section aria-labelledby="offres-title" className="bg-background">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-10 lg:px-14 lg:py-24">
          <Reveal className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">
              {t('offers.audienceLabel')}
            </p>
            <h2 id="offres-title" className="mt-4 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
              {t('products.offersTitle')}
            </h2>
          </Reveal>

          <Reveal delay={80} className="mt-8">
            <SegmentToggle segment={segment} onChange={setSegment} label={t('offers.audienceLabel')} />
          </Reveal>

          <div key={`cards-${segment}`} className="showcase-expand">
            <div id="produits" className="mt-10 grid scroll-mt-24 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
              {PRODUCT_CARDS[segment].map((card, i, arr) => {
                return (
                  <article
                    key={card.titleKey}
                    className={cn(
                      'relative flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-all hover:-translate-y-1 hover:shadow-md',
                      i === arr.length - 1 && 'sm:col-span-2 lg:col-span-1',
                    )}
                  >
                    {card.badgeKey && (
                      <span className="absolute right-4 top-4 z-10 rounded-full bg-[#ff4b00] px-3 py-1 text-[11px] font-bold text-white shadow-sm">
                        {t(card.badgeKey)}
                      </span>
                    )}
                    <img
                      src={card.img}
                      alt={t(card.altKey)}
                      loading="lazy"
                      width={800}
                      height={600}
                      className="aspect-[4/3] w-full object-cover"
                    />
                    <div className="flex flex-1 flex-col gap-2 p-6">
                      <h3 className="text-xl font-bold tracking-tight">{t(card.titleKey)}</h3>
                      <p className="text-sm leading-6 text-muted-foreground">{t(card.descKey)}</p>
                      <a
                        href="#fonctionnement"
                        className="mt-auto inline-flex min-h-11 items-center gap-1.5 pt-2 text-sm font-bold text-brand underline decoration-brand/30 underline-offset-4 hover:decoration-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
                      >
                        {t('common.learnMore')}
                        <ArrowRight className="size-4" aria-hidden="true" />
                      </a>
                    </div>
                  </article>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 3 — Fonctionnement : 3 étapes réelles, adaptées au segment */}
      <section id="fonctionnement" aria-labelledby="how-title" className="scroll-mt-24 bg-muted/60">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-10 lg:px-14 lg:py-24">
          <Reveal className="max-w-2xl">
            <h2 id="how-title" className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
              {t('services.howToTitle')}
            </h2>
          </Reveal>
          <ol key={`steps-${segment}`} className="showcase-expand mt-10 grid gap-4 md:grid-cols-3 lg:gap-6">
            {HOW_STEPS[segment].map((step, i) => (
              <li
                key={step.titleKey}
                className="flex flex-col gap-4 rounded-2xl border border-border bg-background p-6 shadow-sm"
              >
                <span
                  aria-hidden="true"
                  className="flex size-10 items-center justify-center rounded-full bg-brand text-lg font-black text-white"
                >
                  {i + 1}
                </span>
                <img
                  src={step.img}
                  alt={t(step.altKey)}
                  loading="lazy"
                  width={800}
                  height={500}
                  className="aspect-[16/10] w-full rounded-xl object-cover"
                />
                <div>
                  <h3 className="text-lg font-bold tracking-tight">{t(step.titleKey)}</h3>
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">{t(step.descKey)}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 4 — Fidélité : avantage transversal, pas un produit */}
      <section id="fidelite" aria-labelledby="loyalty-title" className="scroll-mt-24 bg-background">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-10 lg:px-14 lg:py-24">
          <Reveal className="flex flex-col gap-6 rounded-2xl border border-brand/20 bg-accent p-6 sm:p-8 lg:flex-row lg:items-center lg:gap-10">
            <img
              src={LOYALTY_IMG.img}
              alt={t(LOYALTY_IMG.altKey)}
              loading="lazy"
              width={400}
              height={400}
              className="aspect-square w-full shrink-0 rounded-xl object-cover sm:w-48"
            />
            <div className="min-w-0 flex-1">
              <h2 id="loyalty-title" className="text-2xl font-bold tracking-tight sm:text-3xl">
                {t('services.loyaltyTitle')}
              </h2>
              <p className="mt-2 max-w-xl text-base leading-7 text-muted-foreground">
                {t('services.loyaltyDescription')}
              </p>
            </div>
            <Button asChild variant="outline" className="min-h-12 shrink-0 rounded-md border-brand/40 bg-background px-6 text-base font-semibold hover:border-brand hover:text-brand">
              <Link to={ROUTE_PATHS.auth.register}>
                {t('common.discover')}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          </Reveal>
        </div>
      </section>

      {/* 5 — Actions : CTA principal contextualisé + comparatif (sticky sur mobile) */}
      <div className="bg-background">
        <div className="mx-auto max-w-7xl px-5 pb-16 sm:px-10 lg:px-14 lg:pb-24">
          <div
            key={`cta-${segment}`}
            className="showcase-expand flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm max-sm:sticky max-sm:bottom-3 max-sm:z-10 max-sm:bg-background/95 max-sm:shadow-lg max-sm:backdrop-blur sm:flex-row sm:items-center sm:gap-5 sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none"
          >
            <Button asChild className="min-h-12 flex-1 rounded-md bg-[#ff4b00] px-6 text-base font-bold text-white hover:bg-[#e34200] sm:flex-none sm:px-8">
              <Link to={segmentCta.to}>
                {t(segmentCta.ctaKey)}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
            <a
              href="#comparatif"
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-md px-4 text-sm font-bold text-brand underline decoration-brand/30 underline-offset-4 hover:decoration-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 sm:justify-start"
            >
              {t('products.compareTitle')}
              <ArrowRight className="size-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>

      {/* 6 — Comparatif */}
      <section aria-labelledby="compare-title" className="bg-muted/60">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <Reveal className="mb-10 max-w-2xl">
            <p className="text-brand text-xs font-bold uppercase tracking-[0.14em]">{t('products.compareEyebrow')}</p>
            <h2 id="compare-title" className="mt-4 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
              {t('products.compareTitle')}
            </h2>
            <p className="mt-3 text-base leading-7 text-muted-foreground">{t('offers.supportsDescription')}</p>
          </Reveal>

          <Reveal delay={120} variant="scale" id="comparatif" className="scroll-mt-24 overflow-hidden rounded-2xl border border-border bg-background shadow-sm">
            <ReusableTable
              columns={compareColumns}
              data={COMPARE_ROWS}
              rowKey="feature"
              searchable={false}
              selectable={false}
              initialPageSize={COMPARE_ROWS.length}
              pageSizeOptions={[COMPARE_ROWS.length]}
            />
          </Reveal>
          <Reveal delay={200}>
            <p className="mt-6 text-center text-sm text-muted-foreground">
              {t('products.pricingNote')}
            </p>
          </Reveal>
        </div>
      </section>
    </div>
  )
}