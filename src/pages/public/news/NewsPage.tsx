// News page rebuilt as an editorial magazine on the landing artistic direction:
// masthead, sticky category bar with live counts, featured article
// and a card grid — with the reading modal kept.
import { useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  ArrowLeft,
  ArrowRight,
  Search,
  Share2,
} from 'lucide-react'
import { Reveal } from '@/components/common'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/components/ui/toast'
import { useNews } from '@/services/queries'
import type { NewsCategory } from '@/types'
import { cn } from '@/lib/utils'
import { formatDate } from '@/utils'

const CATEGORIES: NewsCategory[] = ['promotions', 'fidelite', 'reseau', 'entreprise']

const pexels = (id: string, w: number) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${w}`

/** Visuel plein-bleed de la une, par catégorie (en attendant les photos CMS). */
const CATEGORY_IMAGES: Record<NewsCategory, { src: string; altKey: string }> = {
  promotions: { src: pexels('8475146', 1600), altKey: 'home.imgCardAlt' },
  fidelite: { src: pexels('8476590', 1600), altKey: 'about.imgLoyAlt' },
  reseau: { src: pexels('11876186', 1600), altKey: 'home.imgFindAlt' },
  entreprise: { src: pexels('32060575', 1600), altKey: 'about.imgNetworkAlt' },
}

export function NewsPage() {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const { data: articles, isLoading } = useNews()
  const [category, setCategory] = useState<NewsCategory | 'all'>('all')
  const [query, setQuery] = useState('')

  const counts = useMemo(() => {
    const map = new Map<string, number>()
    for (const article of articles ?? []) {
      map.set(article.category, (map.get(article.category) ?? 0) + 1)
    }
    return map
  }, [articles])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (articles ?? []).filter((article) => {
      if (category !== 'all' && article.category !== category) return false
      if (q === '') return true
      return (
        article.title.toLowerCase().includes(q) ||
        article.excerpt.toLowerCase().includes(q) ||
        t(`news.cat.${article.category}`).toLowerCase().includes(q)
      )
    })
  }, [articles, category, query, t])

  const [featured, ...rest] = filtered

  const tabClass = (active: boolean) =>
    cn(
      '-mb-px inline-flex min-h-11 shrink-0 items-center gap-1.5 border-b-2 px-1 py-3 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2',
      active
        ? 'border-foreground font-bold text-foreground'
        : 'border-transparent font-medium text-muted-foreground hover:text-foreground',
    )

  return (
    <div className="overflow-x-clip">
      {/* 1 — Manchette façon maquette : pastille, titre, onglets + recherche */}
      <section className="bg-background">
        <div className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8 lg:pt-20">
          <p className="hero-enter">
            <span className="inline-flex rounded-md border border-[#ff4b00]/40 px-2.5 py-1 text-xs font-semibold text-[#ff4b00]">
              {t('news.title')}
            </span>
          </p>
          <h1 className="hero-enter mt-5 max-w-3xl text-4xl font-bold leading-[1.05] tracking-tight text-foreground sm:text-5xl" style={{ '--hero-delay': '90ms' } as CSSProperties}>
            {t('news.subtitle')}
          </h1>
        </div>
      </section>

      {/* 2 — Onglets catégories + recherche (sticky) */}
      <div className="z-30 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <nav aria-label={t('news.title')} className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-1 md:mb-0">
            <button type="button" onClick={() => setCategory('all')} aria-pressed={category === 'all'} className={tabClass(category === 'all')}>
              {t('news.all')}
              <span className="text-xs font-medium opacity-60">{articles?.length ?? 0}</span>
            </button>
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                aria-pressed={category === cat}
                className={tabClass(category === cat)}
              >
                {t(`news.cat.${cat}`)}
                <span className="text-xs font-medium opacity-60">{counts.get(cat) ?? 0}</span>
              </button>
            ))}
          </nav>
          <form
            role="search"
            className="flex shrink-0 items-center gap-2"
            onSubmit={(event) => event.preventDefault()}
          >
            <label className="relative min-w-0 flex-1 md:w-48 md:flex-none lg:w-56">
              <span className="sr-only">{t('common.search')}</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t('common.search')}
                className="h-11 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              />
            </label>
            <Button type="submit" className="h-11 shrink-0 rounded-md bg-[#ff4b00] px-5 text-sm font-semibold text-white hover:bg-[#e34200]">
              {t('common.search')}
            </Button>
          </form>
        </div>
      </div>

      {/* 3 — À la une + grille */}
      <section className="bg-background">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          {isLoading ? (
            <div className="space-y-6">
              <Skeleton className="h-72 w-full rounded-2xl" />
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-64 w-full rounded-2xl" />
                ))}
              </div>
            </div>
          ) : filtered.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center text-sm text-muted-foreground">
                {t('common.noResults')}
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-10">
              {featured && (() => {
                const visual = CATEGORY_IMAGES[featured.category]
                return (
                  <Reveal variant="scale">
                    <article className="relative overflow-hidden rounded-2xl shadow-sm">
                      <img
                        src={visual.src}
                        alt={t(visual.altKey)}
                        loading="eager"
                        className="h-[440px] w-full object-cover sm:h-[480px] lg:h-[520px]"
                      />
                      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/30 to-transparent" />
                      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-black/70 to-transparent" />
                      <div className="absolute inset-0 flex flex-col p-6 sm:p-10">
                        <p>
                          <span className="inline-flex rounded-md bg-[#ff4b00] px-2.5 py-1 text-xs font-bold text-white">
                            {t(`news.cat.${featured.category}`)}
                          </span>
                        </p>
                        <h2 className="mt-4 max-w-2xl text-3xl font-bold leading-[1.05] tracking-tight text-white sm:text-4xl lg:text-5xl">
                          {featured.title}
                        </h2>
                        <div className="mt-auto max-w-xl pt-8">
                          <p className="line-clamp-3 text-sm leading-6 text-white/85">
                            {featured.excerpt}
                          </p>
                          <div className="mt-4 flex flex-wrap gap-3">
                            <Button onClick={() => navigate(`/news/${featured.id}`)} className="min-h-11 rounded-md bg-[#ff4b00] px-5 font-semibold text-white hover:bg-[#e34200]">
                              {t('common.readMore')}
                              <ArrowRight className="size-4" aria-hidden="true" />
                            </Button>
                            <Button
                              variant="outline"
                              onClick={() => setCategory(featured.category)}
                              className="min-h-11 rounded-md border-white/60 bg-transparent px-5 font-semibold text-white hover:bg-white/10 hover:text-white"
                            >
                              {t(`news.cat.${featured.category}`)}
                            </Button>
                          </div>
                        </div>
                      </div>
                    </article>
                  </Reveal>
                )
              })()}

              {rest.length > 0 && (
                <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr] lg:gap-14">
                  <div className="space-y-10">
                    {rest.slice(0, 2).map((article, i) => {
                      const visual = CATEGORY_IMAGES[article.category]
                      return (
                        <Reveal key={article.id} delay={i * 70}>
                          <article>
                            <p className="text-[13px] leading-5 text-muted-foreground">
                              {formatDate(article.date)}
                              <span aria-hidden="true" className="mx-2">·</span>
                              <span className="font-semibold text-[#ff4b00]">{t(`news.cat.${article.category}`)}</span>
                            </p>
                            <button
                              type="button"
                              onClick={() => navigate(`/news/${article.id}`)}
                              aria-label={article.title}
                              tabIndex={-1}
                              className="group mt-4 block w-full overflow-hidden rounded-xl focus-visible:outline-none"
                            >
                              <img
                                src={visual.src}
                                alt=""
                                loading="lazy"
                                className="aspect-[16/10] w-full object-cover transition-transform duration-500 group-hover:scale-105"
                              />
                            </button>
                             <h3 className="mt-3 text-[22px] font-bold leading-[1.3] tracking-tight">
                              <button
                                type="button"
                                onClick={() => navigate(`/news/${article.id}`)}
                                className="rounded text-left transition-colors hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
                              >
                                {article.title}
                              </button>
                            </h3>
                            <p className="mt-4 line-clamp-3 text-[15px] leading-7 text-muted-foreground">
                              {article.excerpt}
                            </p>
                          </article>
                        </Reveal>
                      )
                    })}
                  </div>
                  {rest.length > 2 && (
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#ff4b00]">
                        {t('news.topNews')}
                      </p>
                      <div className="mt-4 space-y-8">
                        {rest.slice(2, 5).map((article, i) => {
                          const visual = CATEGORY_IMAGES[article.category]
                          return (
                            <Reveal key={article.id} delay={i * 70}>
                              <article>
                                <button
                                  type="button"
                                  onClick={() => navigate(`/news/${article.id}`)}
                                  aria-label={article.title}
                                  className="group block w-full overflow-hidden rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
                                >
                                  <img
                                    src={visual.src}
                                    alt={t(visual.altKey)}
                                    loading="lazy"
                                    className="aspect-[16/10] w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                  />
                                </button>
                                <h3 className="mt-3 text-lg font-bold leading-snug tracking-tight">
                                  <button
                                    type="button"
                                    onClick={() => navigate(`/news/${article.id}`)}
                                    className="rounded text-left transition-colors hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
                                  >
                                    {article.title}
                                  </button>
                                </h3>
                              </article>
                            </Reveal>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

    </div>
  )
}

export function NewsArticleDetailPage() {
  const { id = '' } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { t } = useTranslation()
  const { toast } = useToast()
  const { data: articles, isLoading } = useNews()
  const article = articles?.find((item) => item.id === id)

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-5 px-4 py-10 sm:px-6 lg:px-8">
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-64 w-full rounded-2xl" />
        <Skeleton className="h-40 w-full" />
      </div>
    )
  }

  if (!article) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <Button variant="ghost" onClick={() => navigate('/news')} className="min-h-11 rounded-md px-2 font-semibold">
          <ArrowLeft className="size-4" aria-hidden="true" />
          {t('news.backToList')}
        </Button>
        <p className="text-muted-foreground mt-6">{t('common.noResults')}</p>
      </section>
    )
  }

  const visual = CATEGORY_IMAGES[article.category]
  const words = `${article.title} ${article.excerpt} ${article.content}`.split(/\s+/).filter(Boolean).length
  const minutes = Math.max(1, Math.round(words / 200))
  const related = [
    ...(articles ?? []).filter((item) => item.id !== article.id && item.category === article.category),
    ...(articles ?? []).filter((item) => item.id !== article.id && item.category !== article.category),
  ].slice(0, 3)
  const paragraphs = article.content.split(/\n{2,}|\n/).map((p) => p.trim()).filter(Boolean)

  const handleShare = () => {
    void navigator.clipboard?.writeText(window.location.href)
    toast.success(t('news.linkCopied'))
  }

  return (
    <div className="overflow-x-clip">
      <article className="mx-auto max-w-4xl px-4 pt-10 sm:px-6 lg:px-8">
        <Button variant="ghost" onClick={() => navigate('/news')} className="min-h-11 rounded-md px-2 font-semibold">
          <ArrowLeft className="size-4" aria-hidden="true" />
          {t('news.backToList')}
        </Button>
        <p className="mt-8 text-[13px] leading-5 text-muted-foreground">
          {formatDate(article.date)}
          <span aria-hidden="true" className="mx-2">·</span>
          <span className="font-semibold text-[#ff4b00]">{t(`news.cat.${article.category}`)}</span>
        </p>
        <h1 className="mt-3 max-w-3xl text-3xl font-extrabold leading-[1.1] tracking-tight sm:text-4xl lg:text-5xl">
          {article.title}
        </h1>
        <img
          src={visual.src}
          alt={t(visual.altKey)}
          loading="eager"
          className="mt-8 aspect-[16/9] w-full rounded-2xl object-cover shadow-sm"
        />

        <div id="details" className="mt-8  p-4 sm:p-8">
          <h2 className="text-xl font-bold tracking-tight sm:text-2xl">{t('news.details')}</h2>
          <dl className="mt-6 grid gap-6 sm:grid-cols-4 sm:gap-8">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{t('ticketHistory.colDate')}</dt>
              <dd className="mt-2 font-semibold tabular-nums">{formatDate(article.date)}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{t('ticketHistory.colAction')}</dt>
              <dd className="mt-2">
                <span className="inline-flex rounded-md bg-transparent px-2.5 py-1 text-xs font-semibold tabular-nums ">
                  {t(`news.cat.${article.category}`)}
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{t('news.readTimeLabel')}</dt>
              <dd className="mt-2 font-semibold tabular-nums">
                {t('news.readTime', { n: minutes })}
              </dd>
            </div>
          <Button variant="outline" size="sm" onClick={handleShare} className="min-h-11 rounded-lg px-5 font-semibold">
            <Share2 className="size-4" aria-hidden="true" />
            {t('news.share')}
          </Button>
          </dl>
          <hr className="my-6 border-border" />
        </div>

        <div className="mt-12 grid gap-10 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-14">
          <aside className="hidden lg:block">
            <nav aria-label={t('news.toc')} className="sticky top-24 space-y-1">
              <p className="px-2 pb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                {t('news.toc')}
              </p>
              {[
                { href: '#details', label: t('news.details') },
                { href: '#article', label: t('news.article') },
                { href: '#more', label: t('news.moreArticles') },
              ].map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="block min-h-11 rounded-md px-2 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
                >
                  {item.label}
                </a>
              ))}
            </nav>
          </aside>

          <div className="min-w-0">
            <div id="article" className="scroll-mt-24">
              <p className="text-lg font-medium leading-8 text-foreground">{article.excerpt}</p>
              <div className="mt-6 space-y-5">
                {paragraphs.map((paragraph, i) => (
                  <p key={i} className="leading-7 text-muted-foreground">{paragraph}</p>
                ))}
              </div>
            </div>
          </div>
        </div>
      </article>

      {related.length > 0 && (
        <section id="more" aria-labelledby="more-articles-title" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#ff4b00]">
                {t('news.title')}
              </p>
              <h2 id="more-articles-title" className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                {t('news.moreArticles')}
              </h2>
            </div>
            <Button onClick={() => navigate('/news')} className="min-h-11 rounded-md bg-[#ff4b00] px-5 font-semibold text-white hover:bg-[#e34200]">
              {t('news.seeAll')}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          </div>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item, i) => {
              const itemVisual = CATEGORY_IMAGES[item.category]
              return (
                <Reveal key={item.id} delay={i * 70}>
                  <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-all hover:-translate-y-1 hover:shadow-md">
                    <button
                      type="button"
                      onClick={() => navigate(`/news/${item.id}`)}
                      aria-label={item.title}
                      tabIndex={-1}
                      className="block overflow-hidden focus-visible:outline-none"
                    >
                      <img
                        src={itemVisual.src}
                        alt=""
                        loading="lazy"
                        className="aspect-[16/10] w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </button>
                    <div className="flex flex-1 flex-col p-5">
                      <p className="text-xs text-muted-foreground">
                        {formatDate(item.date)}
                        <span aria-hidden="true" className="mx-1.5">·</span>
                        <span className="font-semibold text-[#ff4b00]">{t(`news.cat.${item.category}`)}</span>
                      </p>
                      <h3 className="mt-2 font-bold leading-snug tracking-tight">
                        <button
                          type="button"
                          onClick={() => navigate(`/news/${item.id}`)}
                          className="rounded text-left transition-colors hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
                        >
                          {item.title}
                        </button>
                      </h3>
                      <p className="mt-2 line-clamp-2 flex-1 text-sm leading-6 text-muted-foreground">
                        {item.excerpt}
                      </p>
                      <span className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-brand">
                        {t('common.details')}
                        <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                      </span>
                    </div>
                  </article>
                </Reveal>
              )
            })}
          </div>
        </section>
      )}
    </div>
  )
}
