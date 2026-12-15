// Services: approche textuelle numérotée, animée au scroll (sans visuels).
// - ≥768px + motion OK : colonne gauche fixe + timeline pinnée (400dvh, sticky).
// - <768px + motion OK : flux naturel + ligne verticale à progression orange,
//   étape active pilotée par IntersectionObserver (pas de panneau pinné,
//   inadapté au tactile).
// - prefers-reduced-motion : liste statique, tout déplié, sans animation.
// Fond sombre = foreground plum (#2d1b3d), accent = secondary orange (#ff4b00).
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { Reveal } from '@/components/common'
import { ROUTE_PATHS } from '@/routes/routes'
import { cn } from '@/lib/utils'

interface ServiceDef {
  titleKey: string
  descKey: string
  linkKey: string
  to: string
}

const SERVICES: ServiceDef[] = [
  { titleKey: 'about.svcNetworkTitle', descKey: 'about.svcNetworkDesc', linkKey: 'about.svcNetworkLink', to: ROUTE_PATHS.stations },
  { titleKey: 'about.svcPayTitle', descKey: 'about.svcPayDesc', linkKey: 'about.svcPayLink', to: `${ROUTE_PATHS.offres}#produits` },
  { titleKey: 'about.svcLoyTitle', descKey: 'about.svcLoyDesc', linkKey: 'about.svcLoyLink', to: `${ROUTE_PATHS.offres}#fidelite` },
  { titleKey: 'about.svcFleetTitle', descKey: 'about.svcFleetDesc', linkKey: 'about.svcFleetLink', to: `${ROUTE_PATHS.offres}#produits` },
]

function StepNumber({ index, active }: { index: number; active: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex size-14 shrink-0 items-center justify-center rounded-full border text-lg font-extrabold tabular-nums transition-colors duration-300',
        active
          ? 'border-white bg-white text-foreground shadow-lg'
          : 'border-white/25 bg-foreground text-white/60',
      )}
    >
      {String(index + 1).padStart(2, '0')}
    </span>
  )
}

function StepContent({ service, expanded }: { service: ServiceDef; expanded: boolean }) {
  const { t } = useTranslation()
  return (
    <div className="min-w-0 pb-2">
      <h3
        className={cn(
          'text-xl font-bold leading-snug tracking-tight transition-colors duration-300 sm:text-2xl',
          expanded ? 'text-white' : 'text-white/55',
        )}
      >
        {t(service.titleKey)}
      </h3>
      <div
        className={cn(
          'grid transition-[grid-template-rows,opacity] duration-300 ease-out',
          expanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
        )}
      >
        <div className="overflow-hidden">
          <p className="mt-2 max-w-md text-sm leading-6 text-white/70">{t(service.descKey)}</p>
          <Link
            to={service.to}
            tabIndex={expanded ? undefined : -1}
            className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-white underline decoration-secondary decoration-2 underline-offset-4 hover:text-secondary"
          >
            {t(service.linkKey)} <ArrowRight className="size-4 text-secondary" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  )
}

function ShowcaseHeader({ active, total }: { active: number; total: number }) {
  const { t } = useTranslation()
  return (
    <>
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-white/60">{t('about.svcEyebrow')}</p>
      <h2 id="about-services-title" className="mt-4 max-w-md text-3xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-4xl lg:text-[2.75rem]">
        {t('about.svcTitle')}
      </h2>
      <p className="mt-4 max-w-md text-sm leading-7 text-white/70 sm:text-base">{t('about.svcSubtitle')}</p>
      <p aria-hidden="true" className="mt-8 text-sm font-bold tabular-nums text-white/40">
        {String(active + 1).padStart(2, '0')} <span className="mx-1 text-secondary">/</span> {String(total).padStart(2, '0')}
      </p>
    </>
  )
}

export function ServicesShowcase() {
  const { t } = useTranslation()
  const containerRef = useRef<HTMLDivElement>(null)
  const itemRefs = useRef<Array<HTMLLIElement | null>>([])
  const [active, setActive] = useState(0)
  const [progress, setProgress] = useState(0)
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches,
  )
  const [reduceMotion, setReduceMotion] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )

  useEffect(() => {
    const mqNarrow = window.matchMedia('(max-width: 767px)')
    const mqMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => {
      setIsMobile(mqNarrow.matches)
      setReduceMotion(mqMotion.matches)
    }
    update()
    mqNarrow.addEventListener('change', update)
    mqMotion.addEventListener('change', update)
    return () => {
      mqNarrow.removeEventListener('change', update)
      mqMotion.removeEventListener('change', update)
    }
  }, [])

  const pinned = !isMobile && !reduceMotion
  const mobileAnimated = isMobile && !reduceMotion

  // Desktop : progression du panneau pinné (400dvh + sticky).
  useEffect(() => {
    if (!pinned) return
    let raf = 0
    const update = () => {
      raf = 0
      const node = containerRef.current
      if (!node) return
      const rect = node.getBoundingClientRect()
      const total = Math.max(1, rect.height - window.innerHeight)
      const passed = Math.min(1, Math.max(0, -rect.top / total))
      setProgress(passed)
      setActive(Math.min(SERVICES.length - 1, Math.floor(passed * SERVICES.length)))
    }
    const onScroll = () => {
      if (raf === 0) raf = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    const observer = new ResizeObserver(onScroll)
    if (containerRef.current) observer.observe(containerRef.current)
    return () => {
      if (raf !== 0) cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      observer.disconnect()
    }
  }, [pinned])

  // Mobile : progression de la section dans le flux naturel (milieu du viewport).
  useEffect(() => {
    if (!mobileAnimated) return
    let raf = 0
    const update = () => {
      raf = 0
      const node = containerRef.current
      if (!node) return
      const rect = node.getBoundingClientRect()
      const middle = window.innerHeight * 0.5
      setProgress(Math.min(1, Math.max(0, (middle - rect.top) / Math.max(1, rect.height))))
    }
    const onScroll = () => {
      if (raf === 0) raf = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      if (raf !== 0) cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [mobileAnimated])

  // Mobile : étape active = celle qui traverse le centre du viewport.
  useEffect(() => {
    if (!mobileAnimated) return
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const index = Number((entry.target as HTMLElement).dataset.index)
            if (!Number.isNaN(index)) setActive(index)
          }
        }
      },
      { rootMargin: '-35% 0px -55% 0px', threshold: 0 },
    )
    itemRefs.current.forEach((el) => {
      if (el) observer.observe(el)
    })
    return () => observer.disconnect()
  }, [mobileAnimated])

  const scrollToStep = (index: number) => {
    const node = containerRef.current
    if (!node) return
    const rect = node.getBoundingClientRect()
    const top = rect.top + window.scrollY
    const total = Math.max(1, node.offsetHeight - window.innerHeight)
    setActive(index)
    window.scrollTo({ top: top + (total / (SERVICES.length - 1)) * index, behavior: 'smooth' })
  }

  const focusStep = (index: number) => {
    setActive(index)
    itemRefs.current[index]?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  // prefers-reduced-motion : liste statique, tout déplié, sans animation.
  if (reduceMotion) {
    return (
      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-10 lg:px-14 lg:py-24">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-white/60">{t('about.svcEyebrow')}</p>
        <h2 id="about-services-title" className="mt-4 max-w-md text-3xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-4xl">
          {t('about.svcTitle')}
        </h2>
        <p className="mt-4 max-w-md text-sm leading-7 text-white/70 sm:text-base">{t('about.svcSubtitle')}</p>
        <ol className="relative mt-12 space-y-10">
          <span aria-hidden="true" className="absolute bottom-7 left-7 top-7 w-px bg-white/15" />
          {SERVICES.map((service, i) => (
            <li key={service.titleKey} className="relative flex gap-5 sm:gap-7">
              <StepNumber index={i} active />
              <StepContent service={service} expanded />
            </li>
          ))}
        </ol>
      </div>
    )
  }

  // Mobile : flux naturel + ligne verticale à progression orange + étape active.
  if (mobileAnimated) {
    return (
      <div ref={containerRef} className="mx-auto max-w-7xl px-5 py-16 sm:px-10">
        <Reveal>
          <ShowcaseHeader active={active} total={SERVICES.length} />
        </Reveal>
        <ol className="relative mt-10 space-y-2">
          <span aria-hidden="true" className="absolute bottom-10 left-9 top-10 w-px overflow-hidden rounded-full bg-white/15">
            <span className="absolute left-0 top-0 w-full bg-secondary" style={{ height: `${Math.round(progress * 100)}%` }} />
          </span>
          {SERVICES.map((service, i) => {
            const isActive = active === i
            return (
              <li
                key={service.titleKey}
                ref={(el) => {
                  itemRefs.current[i] = el
                }}
                data-index={i}
                className="relative"
              >
                <button
                  type="button"
                  aria-current={isActive ? 'step' : undefined}
                  onClick={() => focusStep(i)}
                  className="flex w-full items-start gap-5 rounded-xl px-2 py-3 text-left transition-colors hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2 focus-visible:ring-offset-foreground"
                >
                  <StepNumber index={i} active={isActive} />
                  <StepContent service={service} expanded={isActive} />
                </button>
              </li>
            )
          })}
        </ol>
      </div>
    )
  }

  return (
    <div ref={containerRef} className="relative h-[400dvh]">
      <div className="sticky top-16 h-[calc(100dvh-4rem)] overflow-hidden">
        <div className="mx-auto grid h-full max-w-7xl items-center gap-10 px-5 sm:px-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16 lg:px-14">
          {/* Colonne gauche fixe : eyebrow + titre + sous-titre + compteur */}
          <div>
            <ShowcaseHeader active={active} total={SERVICES.length} />
          </div>

          {/* Timeline numérotée + progression orange */}
          <ol className="relative flex max-h-full flex-col justify-center gap-2 sm:gap-3">
            <span aria-hidden="true" className="absolute bottom-10 left-9 top-10 w-px overflow-hidden rounded-full bg-white/15">
              <span className="absolute left-0 top-0 w-full bg-secondary" style={{ height: `${Math.round(progress * 100)}%` }} />
            </span>
            {SERVICES.map((service, i) => {
              const isActive = active === i
              return (
                <li key={service.titleKey} className="relative">
                  <button
                    type="button"
                    aria-current={isActive ? 'step' : undefined}
                    onClick={() => scrollToStep(i)}
                    className="flex w-full items-start gap-5 rounded-xl px-2 py-3 text-left transition-colors hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2 focus-visible:ring-offset-foreground sm:gap-7"
                  >
                    <StepNumber index={i} active={isActive} />
                    <StepContent service={service} expanded={isActive} />
                  </button>
                </li>
              )
            })}
          </ol>
        </div>
      </div>
    </div>
  )
}
