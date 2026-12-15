// Enterprise dashboard: KPI overview, Highcharts analytics, activity feed and fleet shortcuts.
// Les graphiques restent affichés même sans données (axes + grille visibles).
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Bell,
  CreditCard,
  Fuel,
  Gift,
  Layers,
  MapPin,
  MessageSquareWarning,
  QrCode,
  Ticket,
  TrendingUp,
  Truck,
  Wallet,
} from 'lucide-react'
import Highcharts from 'highcharts'
import { HighchartsReact } from 'highcharts-react-official'
import { EmptyState, KpiCard, KpiGrid, StatusBadge } from '@/components/common'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'
import { ROUTE_PATHS } from '@/routes/routes'
import { useSpaceRoutes } from '@/hooks'
import { DashboardHeroCard } from '@/components/shared/DashboardHeroCard'
import { useNotifications, useMyDashboard, useMyReclamations, useMySupports, useUser } from '@/services/queries'
import { useMyTransactionList } from '@/pages/client/historique/hooks'
import type { DashboardPeriode } from '@/services/tableau-de-bord'
import { formatDate, formatMontantXOF, formatVolume } from '@/utils'

/* -------------------------------------------------------------------------- */
/* Highcharts global setup                                                     */
/* -------------------------------------------------------------------------- */

Highcharts.setOptions({
  lang: { thousandsSep: ' ', decimalPoint: ',' },
  credits: { enabled: false },
  chart: { backgroundColor: 'transparent', style: { fontFamily: 'inherit' } },
  title: { text: undefined },
})

/** Palette accents used across the charts. */
const MIX_COLORS = ['#5b1a92', '#ff4b00', '#c50063', '#9a56c4', '#b7a7c2'] as const

const GRID_COLOR = 'rgba(148, 163, 184, 0.25)'
const LABEL_STYLE = { color: 'var(--muted-foreground)', fontSize: '11px' }

const TONES = {
  brand: 'bg-[#5b1a92]/10 text-[#5b1a92] dark:text-[#a969d5]',
  secondary: 'bg-[#ff4b00]/10 text-[#d83f00] dark:text-[#ff6a2b]',
  navy: 'bg-[#5b1a92]/10 text-[#5b1a92] dark:text-[#bcaec5]',
  muted: 'bg-muted text-muted-foreground',
} as const

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string)

/** HTML tooltip body styled with theme variables (works in light and dark mode). */
const tooltipHtml = (title: string, value: string) =>
  `<div style="background:var(--card);color:var(--card-foreground);border:1px solid var(--border);border-radius:12px;padding:8px 12px;font-size:12px;box-shadow:0 4px 16px rgba(0,0,0,.08)">` +
  `<div style="color:var(--muted-foreground);margin-bottom:2px">${escapeHtml(title)}</div>` +
  `<div style="font-weight:700">${escapeHtml(value)}</div></div>`

const TOOLTIP_BASE: Highcharts.TooltipOptions = {
  useHTML: true,
  backgroundColor: 'transparent',
  borderWidth: 0,
  shadow: false,
  padding: 0,
}

const kLabel = function (this: Highcharts.AxisLabelsFormatterContextObject) {
  return `${Math.round(Number(this.value) / 1000)}k`
}

function Chart({ options, className }: { options: Highcharts.Options; className?: string }) {
  return (
    <HighchartsReact
      highcharts={Highcharts}
      options={options}
      containerProps={{ className: cn('w-full', className) }}
    />
  )
}

/* -------------------------------------------------------------------------- */
/* Reclamation helpers                                                         */
/* -------------------------------------------------------------------------- */

const STATUTS_RECLAMATION_TERMINES = new Set([
  'RESOLU', 'RESOLUE', 'FERME', 'FERMEE', 'REJETE', 'REJETEE', 'CLOTURE', 'CLOTUREE',
])

type ReclamationStatus = 'ouverte' | 'en_cours' | 'resolue' | 'rejetee'

function statutReclamation(code?: string | null): ReclamationStatus {
  const c = (code ?? '').toUpperCase()
  if (c === 'OUVERT' || c === 'OUVERTE' || c === 'NOUVEAU' || c === 'NOUVELLE') return 'ouverte'
  if (STATUTS_RECLAMATION_TERMINES.has(c)) return c === 'REJETE' || c === 'REJETEE' ? 'rejetee' : 'resolue'
  return 'en_cours'
}

const CLAIM_COLORS: Record<ReclamationStatus, string> = {
  ouverte: '#c50063',
  en_cours: '#ff4b00',
  resolue: '#5b1a92',
  rejetee: '#b7a7c2',
}

/* -------------------------------------------------------------------------- */
/* Skeleton                                                                    */
/* -------------------------------------------------------------------------- */

function DashboardSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-4 pb-8" role="status" aria-label="Chargement du tableau de bord">
      <span className="sr-only">Chargement du tableau de bord</span>

      <Skeleton className="min-h-[240px] w-full rounded-2xl" />

      <section className="grid grid-cols-[repeat(auto-fit,minmax(min(240px,100%),1fr))] gap-3">
        {Array.from({ length: 4 }, (_, index) => (
          <Card key={index} className="gap-0 border-border/60 py-4">
            <CardContent className="flex items-start justify-between gap-3 p-4">
              <div className="w-full space-y-2">
                <Skeleton className="h-3 w-3/5" />
                <Skeleton className="h-6 w-4/5" />
                <Skeleton className="h-3 w-2/3" />
              </div>
              <Skeleton className="size-9 rounded-lg" />
            </CardContent>
          </Card>
        ))}
      </section>

      <section className="grid gap-4 lg:grid-cols-12">
        <Card className="gap-5 py-5 lg:col-span-8">
          <CardHeader className="flex-row items-start justify-between gap-3 px-5">
            <div className="flex-1 space-y-2">
              <Skeleton className="h-5 w-2/5" />
              <Skeleton className="h-4 w-3/5" />
            </div>
            <Skeleton className="h-9 w-28 rounded-md" />
          </CardHeader>
          <CardContent className="px-5">
            <Skeleton className="h-72 w-full" />
          </CardContent>
        </Card>
        <Card className="gap-5 py-5 lg:col-span-4">
          <CardHeader className="space-y-2 px-5">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-4 w-1/3" />
          </CardHeader>
          <CardContent className="space-y-5 px-5">
            <Skeleton className="h-8 w-3/4" />
            <div className="grid grid-cols-2 gap-3">
              {Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={index} className="h-14 rounded-lg" />
              ))}
            </div>
            <Skeleton className="h-48 w-full rounded-full" />
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        {Array.from({ length: 2 }, (_, index) => (
          <Card key={index} className="gap-5 py-5">
            <CardHeader className="space-y-2 px-5">
              <Skeleton className="h-5 w-2/5" />
              <Skeleton className="h-4 w-3/5" />
            </CardHeader>
            <CardContent className="px-5">
              <Skeleton className="h-56 w-full" />
            </CardContent>
          </Card>
        ))}
      </section>

      <section className="grid gap-4 lg:grid-cols-12">
        <Card className="gap-5 py-5 lg:col-span-7">
          <CardContent className="space-y-4 px-5">
            {Array.from({ length: 5 }, (_, index) => (
              <div key={index} className="flex items-center gap-3">
                <Skeleton className="size-8 shrink-0 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
                <Skeleton className="h-3 w-16" />
              </div>
            ))}
          </CardContent>
        </Card>
        <Card className="gap-5 py-5 lg:col-span-5">
          <CardContent className="grid grid-cols-2 gap-2 px-5">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-[4.25rem] rounded-xl" />
            ))}
          </CardContent>
        </Card>
      </section>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Page                                                                        */
/* -------------------------------------------------------------------------- */

export function EnterpriseDashboardPage() {
  const { t } = useTranslation()
  const routes = useSpaceRoutes()
  const { isLoading: userLoading } = useUser()
  const { data: notifications, isLoading: notificationsLoading } = useNotifications()
  const [range, setRange] = useState('7')
  const periode: DashboardPeriode = range === '7' ? '7j' : '30j'
  const { data: dashboard, isLoading: dashLoading } = useMyDashboard(periode)
  const { data: mySupports = [], isLoading: supportsLoading } = useMySupports()
  const { data: myReclamations = [], isLoading: claimsLoading } = useMyReclamations()
  const { data: transactions = [], isLoading: transactionsLoading } = useMyTransactionList()
  const isDashboardLoading =
    userLoading || dashLoading || supportsLoading || claimsLoading || transactionsLoading || notificationsLoading

  const recentTransactions = useMemo(() => transactions.slice(0, 5), [transactions])
  const lastTransaction = transactions[0]

  const statutTransaction = (code?: string | null) => {
    const c = (code ?? '').toUpperCase()
    if (c === 'CONFIRMEE') return 'success'
    if (c === 'ANNULEE') return 'failed'
    return 'pending'
  }

  const actif = (code?: string | null) => (code ?? '').toUpperCase() === 'ACTIF'
  const carteSupports = useMemo(
    () => mySupports.filter((s) => s.type_support?.code === 'CARTE' && actif(s.statut_support?.code)),
    [mySupports],
  )
  const carteTotal = useMemo(
    () => carteSupports.reduce((sum, c) => sum + (c.solde_montant ?? 0), 0),
    [carteSupports],
  )
  const ticketSupports = useMemo(
    () => mySupports.filter((s) => s.type_support?.code === 'TICKET_ELECTRONIQUE' && actif(s.statut_support?.code)),
    [mySupports],
  )
  const ticketTotal = useMemo(
    () => ticketSupports.reduce((sum, s) => sum + (s.solde_montant ?? 0), 0),
    [ticketSupports],
  )
  const activeCards = carteSupports
  const synthese = dashboard?.synthese
  const transactionCount = synthese?.nombre_transactions ?? 0
  const openClaims = useMemo(
    () => myReclamations.filter((c) => !STATUTS_RECLAMATION_TERMINES.has((c.statut?.code ?? '').toUpperCase())),
    [myReclamations],
  )

  const chartData = useMemo(
    () => (synthese?.serie_journaliere ?? []).map((d) => ({ date: d.date, montant: d.montant })),
    [synthese],
  )

  // Agrégats backend sur la période (même source que les graphiques).
  const periodStats = useMemo(() => {
    const best = synthese?.meilleur_jour ?? null
    return {
      total: synthese?.montant_total ?? 0,
      perDay: synthese?.montant_moyen_par_jour ?? 0,
      best: best ? { date: best.date, montant: best.montant } : null,
      volume: synthese?.volume_total ?? 0,
      panierMoyen: synthese?.panier_moyen ?? 0,
      stations: synthese?.stations_actives?.nombre ?? 0,
    }
  }, [synthese])

  const kpiSeries = useMemo(() => {
    const days = synthese?.serie_journaliere ?? []
    return {
      amount: days.map((day) => ({ date: day.date, value: day.montant })),
      transactions: days.map((day) => ({ date: day.date, value: day.transactions })),
      volume: days.map((day) => ({ date: day.date, value: day.volume })),
      average: days.filter((day) => day.transactions > 0).map((day) => ({ date: day.date, value: day.montant / day.transactions })),
    }
  }, [synthese])

  // Répartition par carburant (agrégat backend sur la période).
  const paymentMix = useMemo(
    () =>
      (synthese?.repartition_carburant ?? []).map((entry) => ({
        id: entry.type_carburant_id ?? 0,
        label: entry.carburant,
        montant: entry.montant,
        share: entry.pourcentage,
      })),
    [synthese],
  )

  // Réclamations par statut (graphique).
  const claimsByStatus = useMemo(() => {
    const counts: Record<ReclamationStatus, number> = { ouverte: 0, en_cours: 0, resolue: 0, rejetee: 0 }
    myReclamations.forEach((c) => {
      counts[statutReclamation(c.statut?.code)] += 1
    })
    return counts
  }, [myReclamations])

  const activity = useMemo(() => {
    const fromTransactions = recentTransactions.map((tx) => ({
      id: `tx-${tx.id}`,
      date: tx.date_transaction ?? tx.created_at,
      title: tx.station_display,
      subtitle: `${tx.type_carburant_display} · ${formatVolume(Number(tx.volume_servi ?? 0))}`,
      amount: Number(tx.montant_total ?? 0) as number | null,
      status: statutTransaction(tx.statut) as string | null,
    }))
    const fromClaims = myReclamations.slice(0, 3).map((c) => ({
      id: `cl-${c.id}`,
      date: c.created_at,
      title: c.description ?? c.reference,
      subtitle: c.reference,
      amount: null as number | null,
      status: statutReclamation(c.statut?.code) as string | null,
    }))
    const fromNotifications = (notifications ?? []).slice(0, 3).map((n) => ({
      id: `nt-${n.id}`,
      date: n.date,
      title: n.title,
      subtitle: n.message,
      amount: null as number | null,
      status: null as string | null,
    }))
    return [...fromTransactions, ...fromClaims, ...fromNotifications]
      .sort((a, b) => +new Date(b.date) - +new Date(a.date))
      .slice(0, 6)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recentTransactions, myReclamations, notifications])

  /* ------------------------------ Highcharts ------------------------------ */

  const consumptionOptions = useMemo<Highcharts.Options>(() => {
    const bestDate = periodStats.best?.date
    const isEmpty = !chartData.some((d) => d.montant > 0)
    const days = range === '7' ? 7 : 30

    // Série vide : un point à 0 par jour de la période pour conserver axes et grille.
    const placeholder = Array.from({ length: days }, (_, i) => {
      const d = new Date()
      d.setDate(d.getDate() - (days - 1 - i))
      return { name: formatDate(d.toISOString()), y: 0 }
    })

    return {
      chart: { type: 'areaspline', height: 340, spacing: [8, 8, 4, 4] },
      legend: { enabled: false },
      xAxis: {
        type: 'category',
        tickLength: 0,
        lineColor: GRID_COLOR,
        crosshair: isEmpty ? false : { color: GRID_COLOR, dashStyle: 'Dash' },
        labels: {
          style: LABEL_STYLE,
          formatter: function () {
            return String(this.value).slice(0, 6)
          },
        },
      },
      yAxis: {
        title: { text: undefined },
        min: 0,
        ...(isEmpty ? { max: 1000 } : {}),
        allowDecimals: false,
        gridLineColor: GRID_COLOR,
        gridLineDashStyle: 'Dash',
        labels: { style: LABEL_STYLE, formatter: kLabel },
      },
      tooltip: {
        ...TOOLTIP_BASE,
        enabled: !isEmpty,
        formatter: function () {
          return tooltipHtml(this.name ?? '', formatMontantXOF(this.y ?? 0))
        },
      },
      plotOptions: {
        areaspline: {
          lineWidth: 2.5,
          marker: { enabled: !isEmpty && chartData.length <= 10, radius: 3, symbol: 'circle' },
          enableMouseTracking: !isEmpty,
          states: { hover: { lineWidth: 3 } },
        },
      },
      series: [
        {
          type: 'areaspline',
          name: t('dashboard.amount'),
          color: '#ff4b00',
          fillColor: {
            linearGradient: { x1: 0, y1: 0, x2: 0, y2: 1 },
            stops: [
              [0, 'rgba(255, 75, 0, 0.30)'],
              [1, 'rgba(255, 75, 0, 0)'],
            ],
          },
          data: isEmpty
            ? placeholder
            : chartData.map((d) => ({
                name: formatDate(d.date),
                y: d.montant,
                // Le meilleur jour est mis en évidence.
                ...(bestDate === d.date
                  ? { marker: { enabled: true, radius: 6, fillColor: '#5b1a92', lineColor: '#fff', lineWidth: 2 } }
                  : {}),
              })),
        },
      ],
    }
  }, [chartData, periodStats.best, range, t])

  const fuelOptions = useMemo<Highcharts.Options>(() => {
    const isEmpty = paymentMix.length === 0
    return {
      chart: { type: 'pie', height: 250, spacing: [0, 0, 0, 0] },
      legend: {
        enabled: !isEmpty,
        align: 'center',
        verticalAlign: 'bottom',
        itemStyle: { color: 'var(--foreground)', fontSize: '11px', fontWeight: '500' },
        itemHoverStyle: { color: 'var(--brand, #5b1a92)' },
        symbolRadius: 6,
      },
      tooltip: {
        ...TOOLTIP_BASE,
        enabled: !isEmpty,
        formatter: function () {
          return tooltipHtml(
            this.name ?? '',
            `${formatMontantXOF(this.y ?? 0)} · ${Math.round(this.percentage ?? 0)}%`,
          )
        },
      },
      plotOptions: {
        pie: {
          innerSize: '68%',
          size: '85%',
          borderWidth: 3,
          borderColor: 'transparent',
          showInLegend: !isEmpty,
          enableMouseTracking: !isEmpty,
          dataLabels: { enabled: false },
          states: { hover: { halo: { size: isEmpty ? 0 : 6 } } },
        },
      },
      series: [
        {
          type: 'pie',
          name: t('dashboard.fuelBreakdown'),
          // Anneau gris neutre quand il n'y a aucune donnée.
          data: isEmpty
            ? [{ name: '—', y: 1, color: GRID_COLOR }]
            : paymentMix.map((entry, index) => ({
                name: entry.label,
                y: entry.montant,
                color: MIX_COLORS[index % MIX_COLORS.length],
              })),
        },
      ],
    }
  }, [paymentMix, t])

  const balancesOptions = useMemo<Highcharts.Options>(() => {
    const isEmpty = carteTotal === 0 && ticketTotal === 0
    return {
      chart: { type: 'column', height: 260, spacing: [16, 8, 4, 4] },
      legend: { enabled: false },
      xAxis: {
        categories: [t('dashboard.cardsLabel'), t('dashboard.ticketsLabel')],
        tickLength: 0,
        lineColor: GRID_COLOR,
        labels: { style: { ...LABEL_STYLE, fontSize: '12px' } },
      },
      yAxis: {
        title: { text: undefined },
        min: 0,
        ...(isEmpty ? { max: 1000 } : {}),
        allowDecimals: false,
        gridLineColor: GRID_COLOR,
        gridLineDashStyle: 'Dash',
        labels: { style: LABEL_STYLE, formatter: kLabel },
      },
      tooltip: {
        ...TOOLTIP_BASE,
        enabled: !isEmpty,
        formatter: function () {
          return tooltipHtml(String(this.x), formatMontantXOF(this.y ?? 0))
        },
      },
      plotOptions: {
        column: {
          borderRadius: 8,
          borderWidth: 0,
          pointPadding: 0.12,
          maxPointWidth: 90,
          enableMouseTracking: !isEmpty,
          dataLabels: {
            enabled: true,
            style: { color: 'var(--foreground)', fontSize: '11px', fontWeight: '600', textOutline: 'none' },
            formatter: function () {
              return formatMontantXOF(this.y ?? 0)
            },
          },
        },
      },
      series: [
        {
          type: 'column',
          name: t('dashboard.cardsTitle'),
          data: [
            { y: carteTotal, color: '#5b1a92' },
            { y: ticketTotal, color: '#ff4b00' },
          ],
        },
      ],
    }
  }, [carteTotal, ticketTotal, t])

  const claimsOptions = useMemo<Highcharts.Options>(() => {
    const keys = Object.keys(claimsByStatus) as ReclamationStatus[]
    const isEmpty = keys.every((k) => claimsByStatus[k] === 0)
    return {
      chart: { type: 'bar', height: 260, spacing: [8, 16, 4, 4] },
      legend: { enabled: false },
      xAxis: {
        categories: keys.map((k) => t(`dashboard.claimStatus.${k}`, { defaultValue: k.replace('_', ' ') })),
        tickLength: 0,
        lineColor: GRID_COLOR,
        labels: { style: { ...LABEL_STYLE, fontSize: '12px' } },
      },
      yAxis: {
        title: { text: undefined },
        min: 0,
        ...(isEmpty ? { max: 5 } : {}),
        allowDecimals: false,
        gridLineColor: GRID_COLOR,
        gridLineDashStyle: 'Dash',
        labels: { style: LABEL_STYLE },
      },
      tooltip: {
        ...TOOLTIP_BASE,
        enabled: !isEmpty,
        formatter: function () {
          return tooltipHtml(String(this.x), String(this.y ?? 0))
        },
      },
      plotOptions: {
        bar: {
          borderRadius: 6,
          borderWidth: 0,
          pointPadding: 0.15,
          maxPointWidth: 28,
          enableMouseTracking: !isEmpty,
          dataLabels: {
            enabled: true,
            style: { color: 'var(--foreground)', fontSize: '11px', fontWeight: '600', textOutline: 'none' },
          },
        },
      },
      series: [
        {
          type: 'bar',
          name: t('dashboard.claimsTitle'),
          data: keys.map((k) => ({ y: claimsByStatus[k], color: CLAIM_COLORS[k] })),
        },
      ],
    }
  }, [claimsByStatus, t])

  /* ------------------------------ Quick actions --------------------------- */

  const quickActions = [
    {
      icon: Wallet,
      label: 'dashboard.actionRecharge',
      to: routes.supports,
      tone: 'bg-[#5b1a92] text-white hover:bg-[#4a1478]',
    },
    {
      icon: QrCode,
      label: 'dashboard.actionTicket',
      to: routes.supports,
      tone: 'bg-[#ff4b00] text-white hover:bg-[#e34200]',
    },
    {
      icon: MapPin,
      label: 'dashboard.actionStation',
      to: ROUTE_PATHS.stations,
      tone: 'bg-[#c50063] text-white hover:bg-[#a90055]',
    },
    {
      icon: Truck,
      label: 'dashboard.viewFlotte',
      to: routes.flotteVehicules,
      tone: 'bg-[#9a56c4]/15 text-[#5b1a92] hover:bg-[#9a56c4]/25 dark:text-[#c18be3]',
    },
  ].filter((action) => Boolean(action.to))

  // Reference timestamps captured on mount so relative labels stay stable across re-renders.
  const [mountedAt] = useState(() => Date.now())
  const unreadCount = notifications?.filter((n) => !n.read).length ?? 0

  const formatRelative = (value: string) => {
    const days = Math.round((mountedAt - +new Date(value)) / 86_400_000)
    if (days <= 0) return t('common.today')
    if (days === 1) return t('common.yesterday')
    if (days < 7) return t('common.daysAgo', { count: days })
    return formatDate(value)
  }

  if (isDashboardLoading) return <DashboardSkeleton />

  const viewAllLabel = t('dashboard.viewAll')

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-[clamp(1rem,1.5vw,2rem)] pb-8">
      {/* 1. Hero card (period total + status + pump visual) */}
      <section className="grid grid-cols-1 gap-[clamp(1rem,2vw,1.75rem)]">
        <div className="min-w-0">
          <DashboardHeroCard
            appName={t('app.name')}
            total={formatMontantXOF(periodStats.total)}
            rangeCaption={`${t('dashboard.heroPeriodTotal')} · ${range === '7' ? t('dashboard.range7') : t('dashboard.range30')}`}
            todayLabel={t('dashboard.cardsLabel')}
            todayValue={formatMontantXOF(carteTotal)}
            statusLabel={t('dashboard.ticketsLabel')}
            accountActive
            accountActiveValue={formatMontantXOF(ticketTotal)}
            accountInactiveValue={formatMontantXOF(ticketTotal)}
            alertsLabel={t('dashboard.alertsTitle')}
            alertsValue={`${unreadCount} ${t('dashboard.heroUnread')}`}
            alertsHighlighted={unreadCount > 0}
            claimsLabel={t('dashboard.claimsLabel')}
            claimsValue={String(openClaims.length)}
            claimsHighlighted={openClaims.length > 0}
          />
        </div>
      </section>

      <KpiGrid>
        <KpiCard label={t('dashboard.totalAmount')} category={range === '7' ? t('dashboard.range7') : t('dashboard.range30')} value={formatMontantXOF(periodStats.total)} series={kpiSeries.amount} unit="currency" currencyCode="XOF" variant="area" icon={<Wallet />} tone="brand" />
        <KpiCard label={t('dashboard.transactionsCount')} category={range === '7' ? t('dashboard.range7') : t('dashboard.range30')} value={transactionCount} series={kpiSeries.transactions} unit="count" variant="line" icon={<TrendingUp />} tone="action" />
        <KpiCard label={t('dashboard.totalVolume')} category={range === '7' ? t('dashboard.range7') : t('dashboard.range30')} value={formatVolume(periodStats.volume)} series={kpiSeries.volume} unit="count" valueSuffix=" L" variant="area" icon={<Fuel />} tone="magenta" />
        <KpiCard label={t('dashboard.averageTicket')} category={range === '7' ? t('dashboard.range7') : t('dashboard.range30')} value={formatMontantXOF(periodStats.panierMoyen)} series={kpiSeries.average} unit="currency" currencyCode="XOF" variant="line" icon={<CreditCard />} tone="warning" />
        <KpiCard
          label={t('dashboard.fuelBreakdown')}
          category={range === '7' ? t('dashboard.range7') : t('dashboard.range30')}
          value="—"
          variant="segments"
          segments={paymentMix.map((item, index) => ({ key: `${item.label}-${index}`, label: item.label, value: item.montant }))}
          unit="currency"
          icon={<Ticket />}
          tone="brand"
        />
      </KpiGrid>
      {/* 3. Consumption (Highcharts area) + period summary (Highcharts donut) */}
      <div className="grid gap-[clamp(1rem,1.5vw,2rem)] lg:grid-cols-12">
        <Card className="py-5 lg:col-span-8">
          <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 px-5">
            <div className="min-w-0">
              <CardTitle>{t('dashboard.chartTitle')}</CardTitle>
              <CardDescription>{t('dashboard.chartSubtitle')}</CardDescription>
            </div>
            <Tabs value={range} onValueChange={setRange}>
              <TabsList>
                <TabsTrigger value="7">{t('dashboard.range7')}</TabsTrigger>
                <TabsTrigger value="30">{t('dashboard.range30')}</TabsTrigger>
              </TabsList>
            </Tabs>
          </CardHeader>
          <CardContent className="px-5">
            <Chart options={consumptionOptions} />
          </CardContent>
        </Card>

        <Card className="py-5 lg:col-span-4">
          <CardHeader className="px-5">
            <CardTitle>{t('dashboard.statusSummary')}</CardTitle>
            <CardDescription>{range === '7' ? t('dashboard.range7') : t('dashboard.range30')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 px-5">
            <div>
              <p className="text-muted-foreground text-xs font-medium uppercase tracking-wide">
                {t('dashboard.totalAmount')}
              </p>
              <p className="text-brand mt-1 text-2xl font-bold tracking-tight">{formatMontantXOF(periodStats.total)}</p>
              <p className="text-muted-foreground mt-0.5 text-xs">
                {formatMontantXOF(periodStats.perDay)} {t('dashboard.amountPerDay')}
              </p>
            </div>

            <dl className="grid grid-cols-2 gap-3">
              <div className="bg-muted/50 rounded-lg p-3">
                <dt className="text-muted-foreground text-xs">{t('dashboard.totalVolume')}</dt>
                <dd className="mt-1 text-sm font-semibold">{formatVolume(periodStats.volume)}</dd>
              </div>
              <div className="bg-muted/50 rounded-lg p-3">
                <dt className="text-muted-foreground text-xs">{t('dashboard.averageTicket')}</dt>
                <dd className="mt-1 text-sm font-semibold">{formatMontantXOF(periodStats.panierMoyen)}</dd>
              </div>
              <div className="bg-muted/50 rounded-lg p-3">
                <dt className="text-muted-foreground text-xs">{t('dashboard.stationsActive')}</dt>
                <dd className="mt-1 text-sm font-semibold">{periodStats.stations}</dd>
              </div>
              <div className="bg-muted/50 rounded-lg p-3">
                <dt className="text-muted-foreground text-xs">{t('dashboard.bestDay')}</dt>
                <dd className="mt-1 text-sm font-semibold">
                  {periodStats.best ? formatDate(periodStats.best.date).slice(0, 6) : '—'}
                </dd>
              </div>
            </dl>

            <div>
              <p className="text-muted-foreground mb-1 text-xs font-medium uppercase tracking-wide">
                {t('dashboard.fuelBreakdown')}
              </p>
              <Chart options={fuelOptions} />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 4. Insights: balances + claims by status */}
      <div className="grid gap-[clamp(1rem,1.5vw,2rem)] lg:grid-cols-2">
        <Card className="py-5">
          <CardHeader className="px-5">
            <CardTitle>{t('dashboard.balancesTitle', { defaultValue: 'Soldes par support' })}</CardTitle>
            <CardDescription>
              {t('dashboard.balancesSubtitle', { defaultValue: 'Cartes et tickets électroniques actifs' })}
            </CardDescription>
          </CardHeader>
          <CardContent className="px-5">
            <Chart options={balancesOptions} />
          </CardContent>
        </Card>

        <Card className="py-5">
          <CardHeader className="px-5">
            <CardTitle>{t('dashboard.claimsChartTitle', { defaultValue: 'Réclamations par statut' })}</CardTitle>
            <CardDescription>{t('dashboard.claimsSubtitle')}</CardDescription>
          </CardHeader>
          <CardContent className="px-5">
            <Chart options={claimsOptions} />
          </CardContent>
        </Card>
      </div>

      {/* 5. Activity + quick actions */}
      <div className="grid gap-[clamp(1rem,1.5vw,2rem)] lg:grid-cols-12">
        <Card className="py-5 lg:col-span-7">
          <CardHeader className="flex-row items-start justify-between gap-3 px-5">
            <div className="min-w-0">
              <CardTitle>{t('dashboard.activityTitle')}</CardTitle>
              <CardDescription>{t('dashboard.activitySubtitle')}</CardDescription>
            </div>
            {routes.transactions ? (
              <Button asChild variant="ghost" size="sm" className="shrink-0">
                <Link to={routes.transactions}>
                  {viewAllLabel}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
            ) : null}
          </CardHeader>
          <CardContent className="px-5">
            {activity.length > 0 ? (
              <ol className="relative space-y-0">
                {activity.map((item, index) => {
                  const isTransaction = item.amount !== null
                  const last = index === activity.length - 1
                  return (
                    <li key={item.id} className="relative flex gap-3 pb-4 last:pb-0">
                      {!last && (
                        <span className="bg-border absolute top-8 bottom-0 left-[15px] w-px" aria-hidden="true" />
                      )}
                      <span
                        className={cn(
                          'relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full',
                          isTransaction ? TONES.brand : item.status ? TONES.navy : TONES.muted,
                        )}
                        aria-hidden="true"
                      >
                        {isTransaction ? (
                          <Fuel className="size-4" />
                        ) : item.status ? (
                          <MessageSquareWarning className="size-4" />
                        ) : (
                          <Bell className="size-4" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-3">
                          <p className="min-w-0 truncate text-sm font-medium">{item.title}</p>
                          <p className="text-muted-foreground shrink-0 text-xs">{formatRelative(item.date)}</p>
                        </div>
                        <div className="mt-0.5 flex items-baseline justify-between gap-3">
                          <p className="text-muted-foreground min-w-0 truncate text-xs">{item.subtitle}</p>
                          {isTransaction ? (
                            <p className="shrink-0 text-xs font-semibold">{formatMontantXOF(item.amount ?? 0)}</p>
                          ) : item.status ? (
                            <StatusBadge status={item.status} />
                          ) : null}
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ol>
            ) : (
              <EmptyState title={t('dashboard.activityEmpty')} />
            )}
          </CardContent>
        </Card>

        <Card className="py-5 lg:col-span-5">
          <CardHeader className="px-5">
            <CardTitle>{t('dashboard.quickActions')}</CardTitle>
            <CardDescription>
              {t('dashboard.quickActionsSubtitle', { defaultValue: 'Accès directs aux opérations courantes' })}
            </CardDescription>
          </CardHeader>
          <CardContent className="px-5">
            <div className="grid grid-cols-2 gap-2">
              {quickActions.map((action) => {
                const Icon = action.icon
                return (
                  <Button
                    key={action.label}
                    asChild
                    variant="ghost"
                    className={cn('h-auto justify-start gap-2.5 rounded-xl px-3 py-3 text-left sm:gap-3', action.tone)}
                  >
                    <Link to={action.to!}>
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/20">
                        <Icon className="size-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1 text-sm leading-tight font-semibold text-balance">
                        {t(action.label)}
                      </span>
                    </Link>
                  </Button>
                )
              })}
            </div>
            <div className="mt-4 space-y-1 border-t pt-3">
              {[
                { label: 'dashboard.viewTransactions', to: routes.transactions },
                { label: 'dashboard.viewSupports', to: routes.supports },
                { label: 'dashboard.viewReclamations', to: routes.reclamations },
                { label: 'dashboard.viewFidelite', to: routes.fidelite },
              ]
                .filter((link) => link.to !== undefined)
                .map((link) => (
                  <Link
                    key={link.label}
                    to={link.to!}
                    className="text-muted-foreground hover:text-foreground flex items-center justify-between gap-2 rounded-md py-1.5 text-xs font-medium transition-colors"
                  >
                    {t(link.label)}
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 6. Bottom band: fleet, cards, claims, loyalty */}
      <div className="grid gap-[clamp(1rem,1.5vw,2rem)] sm:grid-cols-2 xl:grid-cols-4">
        <Card className="py-5">
          <CardHeader className="flex-row items-start justify-between gap-3 px-5">
            <div className="min-w-0">
              <CardTitle>{t('dashboard.fleetTitle')}</CardTitle>
              <CardDescription>{t('dashboard.fleetSubtitle')}</CardDescription>
            </div>
            {routes.flotteVehicules ? (
              <Button asChild variant="ghost" size="icon" className="size-8 shrink-0" aria-label={viewAllLabel}>
                <Link to={routes.flotteVehicules}>
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
            ) : null}
          </CardHeader>
          <CardContent className="space-y-2.5 px-5">
            <div className="flex items-center justify-between rounded-lg border p-2.5">
              <span className="flex items-center gap-2 text-xs font-medium">
                <Truck className="text-muted-foreground size-4" aria-hidden="true" />
                {t('dashboard.fleetVehicles')}
              </span>
              <span className="text-sm font-bold">{dashboard?.flotte?.vehicules_actifs ?? 0}</span>
            </div>
            <div className="flex items-center justify-between rounded-lg border p-2.5">
              <span className="flex items-center gap-2 text-xs font-medium">
                <MapPin className="text-muted-foreground size-4" aria-hidden="true" />
                {t('dashboard.fleetDrivers')}
              </span>
              <span className="text-sm font-bold">{dashboard?.flotte?.conducteurs_actifs ?? 0}</span>
            </div>
            <div className="flex items-center justify-between rounded-lg border p-2.5">
              <span className="flex items-center gap-2 text-xs font-medium">
                <Layers className="text-muted-foreground size-4" aria-hidden="true" />
                {t('dashboard.fleetAssignments')}
              </span>
              <span className="text-sm font-bold">{dashboard?.flotte?.affectations_actives ?? 0}</span>
            </div>
          </CardContent>
        </Card>

        <Card className="py-5">
          <CardHeader className="flex-row items-start justify-between gap-3 px-5">
            <div className="min-w-0">
              <CardTitle>{t('dashboard.cardsTitle')}</CardTitle>
              <CardDescription>{t('dashboard.cardsSubtitle')}</CardDescription>
            </div>
            {routes.supports ? (
              <Button asChild variant="ghost" size="icon" className="size-8 shrink-0" aria-label={viewAllLabel}>
                <Link to={routes.supports}>
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
            ) : null}
          </CardHeader>
          <CardContent className="px-5">
            {activeCards.length > 0 ? (
              <ul className="space-y-2">
                {activeCards.slice(0, 4).map((card) => (
                  <li key={card.id} className="flex items-center gap-3 rounded-lg border p-2.5">
                    <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-md', TONES.brand)}>
                      <CreditCard className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold">{card.numero ?? card.numero_unique}</p>
                      {card.date_expiration && (
                        <p className="text-muted-foreground truncate text-xs">
                          {t('dashboard.cardExpires')} {formatDate(card.date_expiration)}
                        </p>
                      )}
                    </div>
                    <p className="shrink-0 text-xs font-bold">{formatMontantXOF(card.solde_montant ?? 0)}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground py-4 text-center text-xs">{t('dashboard.cardsEmpty')}</p>
            )}
          </CardContent>
        </Card>

        <Card className="py-5">
          <CardHeader className="flex-row items-start justify-between gap-3 px-5">
            <div className="min-w-0">
              <CardTitle>{t('dashboard.claimsTitle')}</CardTitle>
              <CardDescription>{t('dashboard.claimsSubtitle')}</CardDescription>
            </div>
            <Button asChild variant="ghost" size="icon" className="size-8 shrink-0" aria-label={viewAllLabel}>
              <Link to={routes.reclamations ?? routes.root}>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="px-5">
            {myReclamations.length > 0 ? (
              <ul className="space-y-2">
                {myReclamations.slice(0, 4).map((claim) => (
                  <li key={claim.id} className="flex items-center gap-3 rounded-lg border p-2.5">
                    <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-md', TONES.secondary)}>
                      <MessageSquareWarning className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold">{claim.description ?? claim.reference}</p>
                      <p className="text-muted-foreground truncate text-xs">{claim.reference}</p>
                    </div>
                    <StatusBadge status={statutReclamation(claim.statut?.code)} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground py-4 text-center text-xs">{t('dashboard.claimsEmpty')}</p>
            )}
          </CardContent>
        </Card>

        <Card className="border-brand/30 bg-brand/5 gap-0 py-5 shadow-none">
          <CardContent className="flex h-full flex-col justify-between gap-4 p-5">
            <div className="flex items-start gap-3">
              <span className="bg-brand/15 text-brand flex size-10 shrink-0 items-center justify-center rounded-xl">
                <Gift className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold">{t('dashboard.loyaltyTitle')}</p>
                <p className="text-muted-foreground text-xs">{t('dashboard.loyaltySubtitle')}</p>
              </div>
            </div>
            <div>
              <p className="text-brand text-3xl font-bold tracking-tight">
                {new Intl.NumberFormat('fr-FR').format(dashboard?.fidelite?.solde_points ?? 0)}
              </p>
              <p className="text-muted-foreground text-xs">{t('dashboard.loyaltyPoints')}</p>
              {routes.fidelite ? (
                <Button asChild size="sm" className="mt-3 w-full bg-brand text-brand-foreground hover:bg-brand/90">
                  <Link to={routes.fidelite}>
                    {t('dashboard.viewFidelite')}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </Button>
              ) : null}
            </div>
          </CardContent>
        </Card>
      </div>

      {lastTransaction?.est_mode_degrade && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Badge variant="outline">{t('transactions.degraded')}</Badge>
          <span>{t('transactions.degradedHint')}</span>
        </div>
      )}
    </div>
  )
}
