// Page unique « cartes & tickets » pour les espaces entreprise et particulier.
//
// Le design, les KPI, les onglets et la logique d'affichage sont partagés. Seules
// varient les données d'entrée (commandes `/ventes/commandes/` vs
// `/clients/commandes/`) et le périmètre d'actions : le particulier n'a ni
// conducteur/flotte ni action mockée (blocage, recharge, transfert, annulation).
import { useMemo, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import QRCode from 'react-qr-code'
import {
  Activity,
  ArrowLeftRight,
  CreditCard,
  Eye,
  Mail,
  Plus,
  QrCode,
  Ticket,
  Trash2,
  Wallet,
} from 'lucide-react'
import {
  FormModalLayout,
  KpiCard,
  KpiGrid,
  OtpDialog,
  StatusBadge,
  SUPPORT_LABEL_KEYS,
} from '@/components/common'
import {
  ReusableTable,
  type ReusableTableColumn,
  type ReusableTableRowAction,
} from '@/components/shared'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Modal, ModalFooter } from '@/components/ui/modal'
import { Select } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useToast } from '@/components/ui/toast'
import {
  useBlockCard,
  useCancelTicket,
  useClientSupports,
  useRechargeCard,
  useStatutsSupportRef,
  useTransferCard,
  useTypesSupportRef,
  useUnblockCard,
} from '@/services/queries'
import { useAuthStore } from '@/store'
import {
  CarteDialogeu,
  canShowCommandeCarte,
  commandeCarteNumero,
  isCommandeCarte,
} from '@/pages/client/supports/order/components'
import {
  useCommandeList,
  useTypesCarburantList,
} from '@/pages/client/supports/order/hooks'
import {
  useDevises,
  useMesCommandes,
  useStatutsCommande,
} from '@/pages/client/commandes/hooks'
import type {
  Commande as ClientCommande,
  StatutCommandeRef,
} from '@/pages/client/commandes/types'
import type { TypeCarburantRef } from '@/pages/client/supports/order/components/commandeCarte'
import { listTypesCommande } from '@/pages/client/supports/order/services'
import type { Commande as LegacyCommande } from '@/pages/client/supports/order/types'
import type { UiSupport } from './supportMapping'
import { GenerateTicketDialog, type TicketSourceCard } from './GenerateTicketDialog'
import { TicketDialogeu } from './TicketDialogeu'
import {
  isActiveSupport,
  isCardSupport,
  isTicketSupport,
  supportStatusKind,
  toUiSupport,
} from './supportMapping'
import { formatAmountWithCurrency, formatDate, formatVolume } from '@/utils'
import { getClientSupportQrCode } from '@/services/supports'

export type ClientSupportsVariant = 'entreprise' | 'particulier'

interface ClientSupportsPageProps {
  variant?: ClientSupportsVariant
}

type OtpAction =
  | { kind: 'block'; cardId: string }
  | { kind: 'unblock'; cardId: string }
  | { kind: 'recharge'; cardId: string; amount: number; mode: string }
  | { kind: 'transfer'; fromCardId: string; toCardId: string; amount: number }
  | { kind: 'cancelTicket'; ticketId: string }
  | null

type Ref = { code?: string | null; description?: string | null }

/** Valeur et libellé secondaire affichés dans un `KpiCard`. */
function KpiContent({ value, hint }: { value: ReactNode; hint: string }) {
  return (
    <div className="space-y-1">
      <div className="text-[1.75rem] font-medium leading-none tracking-tight tabular-nums sm:text-[2rem]">
        {value}
      </div>
      <div className="text-muted-foreground text-xs">{hint}</div>
    </div>
  )
}

/** Adapte une commande `/clients/commandes/` au contrôleur de carte partagé. */
function toLegacyCommande(
  commande: ClientCommande,
  typeRef?: Ref | null,
  statutRef?: Ref | null,
  titulaire = '',
): LegacyCommande {
  return {
    id: commande.id,
    client: commande.client ?? '',
    client_display: titulaire,
    type_commande: commande.type_commande ?? 0,
    type_commande_display: typeRef?.code ?? commande.type_display ?? '',
    montant_total: commande.montant == null ? null : String(commande.montant),
    devise: commande.devise ?? null,
    mode_paiement:
      typeof commande.mode_reglement === 'number' ? commande.mode_reglement : null,
    mode_paiement_display: commande.mode_reglement_display ?? '',
    statut_commande: commande.statut_commande ?? 0,
    statut_commande_display:
      statutRef?.code ?? commande.statut_code ?? commande.statut ?? commande.statut_display,
    reference_paiement: commande.reference_paiement ?? null,
    validee_par: commande.validee_par ?? null,
    validee_par_username: commande.validee_par_username ?? null,
    date_commande: commande.date_commande ?? null,
    date_livraison: null,
    date_reglement: null,
    numero_carte: null,
    type_carburant: commande.type_carburant ?? null,
    // Le particulier n'a pas de flotte : aucune immatriculation n'est affichée.
    immatriculation: null,
    qr_code_data: null,
    qr_code_image: null,
    qr_code: null,
    created_at: commande.created_at,
    updated_at: commande.updated_at,
  }
}

export function ClientSupportsPage({ variant = 'entreprise' }: ClientSupportsPageProps) {
  const { t } = useTranslation()
  const { toast } = useToast()
  const user = useAuthStore((state) => state.user)
  const isParticulier = variant === 'particulier'

  const titulaire =
    user?.clientDisplay?.trim() ||
    [user?.firstName, user?.lastName].filter(Boolean).join(' ') ||
    user?.email ||
    ''
  const commandesFilters = useMemo(
    () => ({
      page_size: 200,
      ...(user?.clientId ? { client: user.clientId } : {}),
    }),
    [user],
  )

  const { data: supportsData } = useClientSupports()
  const { data: typesSupport = [] } = useTypesSupportRef()
  const { data: statutsSupport = [] } = useStatutsSupportRef()

  // Deux sources de commandes, un seul composant : entreprise = back-office
  // `/ventes/commandes/`, particulier = `/clients/commandes/` scoping compris.
  const { data: commandesEntreprise = [] } = useCommandeList(!isParticulier)
  const { data: commandesClientData } = useMesCommandes(commandesFilters, isParticulier)
  const { data: typesCommande = [] } = useQuery({
    queryKey: ['commandes', 'types'],
    queryFn: listTypesCommande,
  })
  const { data: statutsCommande = [] } = useStatutsCommande(isParticulier)
  const { data: carburantsClient = [] } = useTypesCarburantList(isParticulier)
  const { data: devises = [] } = useDevises()

  const typesCarburant = useMemo<TypeCarburantRef[]>(
    () => carburantsClient.map((item) => ({ ...item, description: item.description ?? null })),
    [carburantsClient],
  )

  const commandes = useMemo<LegacyCommande[]>(
    () =>
      isParticulier
        ? (commandesClientData?.results ?? []).map((commande) =>
            toLegacyCommande(
              commande,
              typesCommande.find((item) => item.id === commande.type_commande),
              statutsCommande.find(
                (item: StatutCommandeRef) => item.id === commande.statut_commande,
              ),
              titulaire,
            ),
          )
        : commandesEntreprise,
    [
      isParticulier,
      commandesClientData,
      commandesEntreprise,
      typesCommande,
      statutsCommande,
      titulaire,
    ],
  )

  const [carteCommande, setCarteCommande] = useState<LegacyCommande | null>(null)
  const block = useBlockCard()
  const unblock = useUnblockCard()
  const recharge = useRechargeCard()
  const transfer = useTransferCard()
  const cancel = useCancelTicket()

  const [qrCard, setQrCard] = useState<UiSupport | null>(null)
  const [qrTicket, setQrTicket] = useState<UiSupport | null>(null)
  const activeQrSupport = qrCard ?? qrTicket
  const { data: activeQr } = useQuery({
    queryKey: ['client-support-qr', activeQrSupport?.id],
    queryFn: () => getClientSupportQrCode(activeQrSupport!.id),
    enabled: Boolean(activeQrSupport),
  })

  const [rechargeFor, setRechargeFor] = useState<UiSupport | null>(null)
  const [rechargeAmount, setRechargeAmount] = useState('')
  const [rechargeMode, setRechargeMode] = useState('wave')

  const [transferFrom, setTransferFrom] = useState<UiSupport | null>(null)
  const [transferTarget, setTransferTarget] = useState('')
  const [transferAmount, setTransferAmount] = useState('')

  const [ticketOpen, setTicketOpen] = useState(false)
  const [ticketCarte, setTicketCarte] = useState<string | null>(null)
  const [ticketView, setTicketView] = useState<UiSupport | null>(null)

  const [otpAction, setOtpAction] = useState<OtpAction>(null)

  // Payload /clients/supports/ → vue unifiée, codes résolus via les
  // référentiels types/statuts de support.
  const supports = useMemo<UiSupport[]>(
    () => (supportsData ?? []).map((item) => toUiSupport(item, typesSupport, statutsSupport)),
    [supportsData, typesSupport, statutsSupport],
  )
  const cards = useMemo(() => supports.filter(isCardSupport), [supports])
  const tickets = useMemo(
    () =>
      supports
        .filter(isTicketSupport)
        .sort((a, b) => {
          const dateA = Date.parse(a.created_at || a.date_emission || '') || 0
          const dateB = Date.parse(b.created_at || b.date_emission || '') || 0
          return dateB - dateA
        }),
    [supports],
  )

  const numeroCarte = (commande: LegacyCommande) =>
    commandeCarteNumero(commande) ?? commande.id.slice(0, 8)

  // Commandes de type « Carte » dont le support a bien été émis.
  const commandeCartes = useMemo(
    () =>
      commandes.filter((commande) => {
        const typeRef = typesCommande.find((item) => item.id === commande.type_commande)
        if (!isCommandeCarte(commande, typeRef)) return false
        const numero = numeroCarte(commande)
        return cards.some(
          (card) =>
            card.commande === commande.id ||
            (Boolean(numero) &&
              (card.numero_carte === numero || card.numero_unique === numero)),
        )
      }),
    [commandes, typesCommande, cards],
  )

  const deviseCode = (id?: number | null) =>
    devises.find((devise) => devise.id === id)?.code ||
    devises.find((devise) => devise.id === id)?.symbole ||
    'BIF'
  const supportDevise = (support: UiSupport) => {
    const card = cards.find((item) =>
      item.id === support.id ||
      item.numero_unique === support.numero_carte ||
      item.numero_carte === support.numero_carte,
    )
    const commande = commandes.find((item) =>
      item.id === support.commande ||
      item.id === card?.commande ||
      numeroCarte(item) === support.numero_carte,
    )
    return deviseCode(commande?.devise)
  }

  // Cartes sources pour émettre un ticket : commandes carte + supports carte.
  const sourceCards = useMemo<TicketSourceCard[]>(() => {
    const fromOrders = commandeCartes.map((commande) => {
      const numero = numeroCarte(commande)
      const supportCard = cards.find(
        (card) =>
          card.commande === commande.id ||
          card.numero_carte === numero ||
          card.numero_unique === numero,
      )
      return {
        numeroCarte: numero,
        label: [numero, commande.client_display].filter(Boolean).join(' — '),
        typeCarburant: commande.type_carburant,
        devise: commande.devise,
        soldeMontant: supportCard?.solde_montant ?? null,
      }
    })
    const fromSupports = cards
      .map((card) => {
        const numero = card.numero_carte?.trim() || card.numero_unique.trim()
        const commande = commandeCartes.find((item) => item.id === card.commande)
        return {
          numeroCarte: numero,
          label: numero,
          typeCarburant: commande?.type_carburant,
          devise: commande?.devise,
          soldeMontant: card.solde_montant,
        }
      })
      .filter((card) => Boolean(card.numeroCarte))
    const seen = new Set<string>()
    return [...fromOrders, ...fromSupports].filter((card) => {
      if (seen.has(card.numeroCarte)) return false
      seen.add(card.numeroCarte)
      return true
    })
  }, [commandeCartes, cards])

  const vehicleLabel = (support: UiSupport) => support.vehicule_display ?? '—'

  // Synthèse cartes + tickets, indépendante des onglets.
  const soldesParDevise = supports.reduce<Record<string, number>>((totals, support) => {
    const devise = supportDevise(support)
    totals[devise] = (totals[devise] ?? 0) + (Number(support.solde_montant) || 0)
    return totals
  }, {})
  const supportsActifs = supports.filter(isActiveSupport).length

  const supportStatus = (support: UiSupport): string => supportStatusKind(support)

  const carteColumns: ReusableTableColumn<LegacyCommande>[] = [
    {
      key: 'numero',
      header: t('cardsTickets.cardNumber'),
      accessor: numeroCarte,
      sortable: true,
      render: (commande) => (
        <span className="font-mono text-xs font-semibold">{numeroCarte(commande)}</span>
      ),
    },
    {
      key: 'client',
      header: t('cardsTickets.holder'),
      accessor: (commande) => commande.client_display || commande.client,
      sortable: true,
      render: (commande) => (
        <span className="text-muted-foreground text-sm">
          {commande.client_display || commande.client || '—'}
        </span>
      ),
    },
    ...(isParticulier
      ? []
      : [{
          key: 'immatriculation',
          header: t('cardsTickets.vehicle'),
          accessor: (commande: LegacyCommande) => commande.immatriculation ?? '',
          className: 'hidden lg:table-cell',
          render: (commande: LegacyCommande) => (
            <span className="text-muted-foreground text-sm">
              {commande.immatriculation || '—'}
            </span>
          ),
        }]),
    {
      key: 'statut_commande_display',
      header: t('common.status'),
      accessor: (commande) => commande.statut_commande_display,
      sortable: true,
      render: (commande) => (
        <Badge variant="secondary" className="rounded-full">
          {commande.statut_commande_display || '—'}
        </Badge>
      ),
    },
    {
      key: 'montant_total',
      header: t('cardsTickets.amount'),
      accessor: (commande) => Number(commande.montant_total) || 0,
      className: 'hidden tabular-nums md:table-cell',
      render: (commande) => (
        <span className="font-semibold">
          {formatAmountWithCurrency(
            Number(commande.montant_total) || 0,
            deviseCode(commande.devise),
          )}
        </span>
      ),
    },
  ]

  const ticketColumns: ReusableTableColumn<UiSupport>[] = [
    {
      key: 'numero_unique',
      header: t('cardsTickets.ticketNumber'),
      sortable: true,
      render: (ticket) => (
        <span className="font-mono text-xs font-semibold">{ticket.numero_unique}</span>
      ),
    },
    {
      key: 'beneficiaire',
      header: t('cardsTickets.beneficiaryName'),
      accessor: (ticket) =>
        [ticket.beneficiaire_nom, ticket.beneficiaire_telephone].filter(Boolean).join(' '),
      render: (ticket) => {
        const beneficiaire = [ticket.beneficiaire_nom, ticket.beneficiaire_telephone]
          .filter(Boolean)
          .join(' · ')
        return (
          <span className="text-muted-foreground text-sm">{beneficiaire || '—'}</span>
        )
      },
    },
    {
      key: 'statut',
      header: t('common.status'),
      accessor: supportStatus,
      sortable: true,
      render: (ticket) => <StatusBadge status={supportStatus(ticket)} />,
    },
    {
      key: 'date_expiration',
      header: t('cardsTickets.expires'),
      accessor: (ticket) => ticket.date_expiration ?? ticket.date_emission ?? '',
      sortable: true,
      render: (ticket) => formatDate(ticket.date_expiration ?? ''),
    },
    {
      key: 'solde_montant',
      header: t('cardsTickets.balance'),
      accessor: (ticket) => Number(ticket.solde_montant) || 0,
      className: 'hidden tabular-nums md:table-cell',
      render: (ticket) => (
        <span className="font-semibold">
          {formatAmountWithCurrency(ticket.solde_montant, supportDevise(ticket))}
        </span>
      ),
    },
    {
      key: 'solde_volume',
      header: t('cardsTickets.volume'),
      accessor: (ticket) => Number(ticket.solde_volume) || 0,
      className: 'hidden tabular-nums md:table-cell',
      render: (ticket) => formatVolume(ticket.solde_volume ?? 0),
    },
  ]

  const carteRowActions = (
    commande: LegacyCommande,
  ): ReusableTableRowAction<LegacyCommande>[] => {
    const eligible = canShowCommandeCarte(
      commande,
      typesCommande.find((item) => item.id === commande.type_commande),
    )
    if (!eligible) return []
    return [
      {
        label: t('commandes.viewCarte'),
        icon: CreditCard,
        onClick: () => setCarteCommande(commande),
      },
      {
        label: t('cardsTickets.newTicket'),
        icon: Ticket,
        onClick: () => openGenerateTicket(numeroCarte(commande)),
      },
    ]
  }

  const ticketRowActions = (ticket: UiSupport): ReusableTableRowAction<UiSupport>[] => [
    {
      label: t('cardsTickets.viewTicket'),
      icon: Eye,
      onClick: () => setTicketView(ticket),
    },
    {
      label: t('cardsTickets.qr'),
      icon: QrCode,
      onClick: () => setQrTicket(ticket),
    },
    {
      label: t('cardsTickets.send'),
      icon: Mail,
      onClick: () => sendTicket(ticket),
    },
    // L'annulation de ticket passe par mockApi : jamais exposée au particulier.
    ...(!isParticulier && isActiveSupport(ticket)
      ? [{
          label: t('cardsTickets.cancel'),
          icon: Trash2,
          onClick: () => setOtpAction({ kind: 'cancelTicket', ticketId: ticket.id }),
          destructive: true,
        }]
      : []),
  ]

  const confirmOtp = async () => {
    // Le particulier ne dispose d'aucune de ces actions (elles reposent sur
    // mockApi) : aucun OTP ne doit être confirmé depuis son espace.
    if (!otpAction || isParticulier) return
    switch (otpAction.kind) {
      case 'block':
        await block.mutateAsync(otpAction.cardId)
        toast.success(t('cardsTickets.blockOk'))
        break
      case 'unblock':
        await unblock.mutateAsync(otpAction.cardId)
        toast.success(t('cardsTickets.unblockOk'))
        break
      case 'recharge':
        await recharge.mutateAsync({
          cardId: otpAction.cardId,
          amount: otpAction.amount,
          mode: otpAction.mode,
        })
        toast.success(t('cardsTickets.rechargeOk'))
        break
      case 'transfer':
        await transfer.mutateAsync({
          fromCardId: otpAction.fromCardId,
          toCardId: otpAction.toCardId,
          amount: otpAction.amount,
        })
        toast.success(t('cardsTickets.transferOk'))
        break
      case 'cancelTicket':
        await cancel.mutateAsync(otpAction.ticketId)
        toast.success(t('cardsTickets.ticketCancelled'))
        break
    }
  }

  const submitRecharge = () => {
    if (!rechargeFor || !Number(rechargeAmount)) return
    setOtpAction({
      kind: 'recharge',
      cardId: rechargeFor.id,
      amount: Number(rechargeAmount),
      mode: rechargeMode,
    })
    setRechargeFor(null)
    setRechargeAmount('')
  }

  const submitTransfer = () => {
    if (!transferFrom || !transferTarget || !Number(transferAmount)) return
    setOtpAction({
      kind: 'transfer',
      fromCardId: transferFrom.id,
      toCardId: transferTarget,
      amount: Number(transferAmount),
    })
    setTransferFrom(null)
    setTransferTarget('')
    setTransferAmount('')
  }

  const openGenerateTicket = (numero?: string | null) => {
    setTicketCarte(numero ?? null)
    setTicketOpen(true)
  }

  const sendTicket = (ticket: UiSupport) => {
    toast.success(t('cardsTickets.ticketSent'), ticket.beneficiaire_telephone ?? '')
  }

  const otpTitle =
    otpAction?.kind === 'block'
      ? t('cardsTickets.otpBlock')
      : otpAction?.kind === 'unblock'
        ? t('cardsTickets.otpUnblock')
        : otpAction?.kind === 'recharge'
          ? t('cardsTickets.otpRecharge')
          : otpAction?.kind === 'transfer'
            ? t('cardsTickets.otpTransfer')
            : otpAction?.kind === 'cancelTicket'
              ? t('cardsTickets.otpCancel')
              : ''

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t('account.cardsTickets')}</h1>
        <p className="text-muted-foreground text-sm">{t('cardsTickets.subtitle')}</p>
      </div>

      <KpiGrid>
        <KpiCard
          label={t('cardsTickets.kpi.cards')}
          value={cards.length}
          icon={<CreditCard />}
          tone="brand"
          hint={t('cardsTickets.kpi.cardsHint')}
          valueDisplay={
            <KpiContent value={cards.length} hint={t('cardsTickets.kpi.cardsHint')} />
          }
        />
        <KpiCard
          label={t('cardsTickets.kpi.tickets')}
          value={tickets.length}
          icon={<Ticket />}
          tone="action"
          hint={t('cardsTickets.kpi.ticketsHint')}
          valueDisplay={
            <KpiContent value={tickets.length} hint={t('cardsTickets.kpi.ticketsHint')} />
          }
        />
        <KpiCard
          label={t('cardsTickets.kpi.balance')}
          value={Object.keys(soldesParDevise).length === 0 ? '0 BIF' : ''}
          icon={<Wallet />}
          tone="magenta"
          hint={t('cardsTickets.kpi.balanceHint')}
          valueDisplay={
            <KpiContent
              value={
                Object.keys(soldesParDevise).length === 0
                  ? '0 BIF'
                  : Object.entries(soldesParDevise).map(([devise, montant]) => (
                      <span key={devise} className="mr-2 inline-block">
                        {formatAmountWithCurrency(montant, devise)}
                      </span>
                    ))
              }
              hint={t('cardsTickets.kpi.balanceHint')}
            />
          }
        />
        <KpiCard
          label={t('cardsTickets.kpi.active')}
          value={supportsActifs}
          icon={<Activity />}
          tone="secondary"
          hint={t('cardsTickets.kpi.activeHint')}
          valueDisplay={
            <KpiContent value={supportsActifs} hint={t('cardsTickets.kpi.activeHint')} />
          }
        />
      </KpiGrid>

      <Tabs defaultValue="cards">
        <TabsList>
          <TabsTrigger value="cards">
            <CreditCard className="size-4" aria-hidden="true" />
            {t('cardsTickets.tabCards')}
          </TabsTrigger>
          <TabsTrigger value="tickets">
            <QrCode className="size-4" aria-hidden="true" />
            {t('cardsTickets.tabTickets')}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="cards" className="space-y-4">
          <ReusableTable
            data={commandeCartes}
            columns={carteColumns}
            rowActions={carteRowActions}
            rowKey="id"
            selectable={false}
            initialPageSize={10}
            searchPlaceholder={t('common.search')}
            emptyMessage={t('common.noData')}
            labels={{ action: t('common.actions') }}
            banner={
              <div className="border-b border-border px-4 py-3">
                <h2 className="font-semibold">{t('cardsTickets.orderCardsTitle')}</h2>
                <p className="text-muted-foreground text-sm">{t('cardsTickets.orderCardsDesc')}</p>
              </div>
            }
          />
        </TabsContent>

        <TabsContent value="tickets" className="space-y-4">
          <ReusableTable
            data={tickets}
            columns={ticketColumns}
            rowActions={ticketRowActions}
            rowKey="id"
            selectable={false}
            initialPageSize={10}
            searchPlaceholder={t('common.search')}
            emptyMessage={t('common.noData')}
            labels={{ action: t('common.actions') }}
            banner={
              <div className="border-b border-border px-4 py-3">
                <h2 className="font-semibold">{t('cardsTickets.ticketsTitle')}</h2>
                <p className="text-muted-foreground text-sm">{t('cardsTickets.ticketsSubtitle')}</p>
              </div>
            }
            toolbarActions={
              <Button onClick={() => openGenerateTicket()}>
                <Plus className="size-4" aria-hidden="true" />
                {t('cardsTickets.newTicket')}
              </Button>
            }
          />
        </TabsContent>
      </Tabs>

      <Modal
        open={qrCard !== null}
        onClose={() => setQrCard(null)}
        title={t('cardsTickets.qrTitle')}
        description={qrCard?.numero_unique}
      >
        <div className="flex flex-col items-center gap-4">
          {qrCard && (
            <div className="bg-white rounded-xl border p-4">
              <QRCode value={activeQr?.token ?? qrCard.qr_code_data ?? ''} size={200} />
            </div>
          )}
          <p className="text-muted-foreground text-sm">{t('cardsTickets.qrHint')}</p>
        </div>
      </Modal>

      <Modal
        open={qrTicket !== null}
        onClose={() => setQrTicket(null)}
        title={t('cardsTickets.ticketQrTitle')}
        description={qrTicket?.numero_unique}
      >
        <div className="flex flex-col items-center gap-4">
          {qrTicket && (
            <div className="bg-white rounded-xl border p-4">
              <QRCode value={activeQr?.token ?? qrTicket.qr_code_data ?? ''} size={200} />
            </div>
          )}
          <p className="text-muted-foreground text-sm">{t('cardsTickets.ticketQrHint')}</p>
        </div>
      </Modal>

      {!isParticulier && (
        <>
          <Modal
            open={rechargeFor !== null}
            onClose={() => setRechargeFor(null)}
            bodyClassName="px-0 pb-0"
            className="rounded-2xl sm:max-w-3xl"
          >
            <form
              onSubmit={(e) => {
                e.preventDefault()
                submitRecharge()
              }}
            >
              <FormModalLayout
                aside={{
                  icon: Wallet,
                  title: t('formModal.recharge.title'),
                  description: t('formModal.recharge.description'),
                }}
                title={t('cardsTickets.rechargeTitle')}
                hint={rechargeFor ? `${rechargeFor.numero_unique} · ${supportDevise(rechargeFor)}` : undefined}
                onClose={() => setRechargeFor(null)}
                footer={
                  <ModalFooter className="mt-0">
                    <Button type="button" variant="outline" onClick={() => setRechargeFor(null)}>
                      {t('common.cancel')}
                    </Button>
                    <Button type="submit">{t('cardsTickets.continue')}</Button>
                  </ModalFooter>
                }
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="grid gap-2">
                    <Label htmlFor="recharge-amount">
                      {t('cardsTickets.amount')} ({rechargeFor ? supportDevise(rechargeFor) : 'BIF'})
                    </Label>
                    <Input
                      id="recharge-amount"
                      type="number"
                      inputMode="numeric"
                      min="0"
                      required
                      value={rechargeAmount}
                      onChange={(e) => setRechargeAmount(e.target.value)}
                      placeholder="50 000"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="recharge-mode">{t('cardsTickets.mode')}</Label>
                    <Select id="recharge-mode" value={rechargeMode} onChange={(e) => setRechargeMode(e.target.value)}>
                      {(['wave', 'orange-money', 'carte'] as const).map((mode) => (
                        <option key={mode} value={mode}>
                          {t(SUPPORT_LABEL_KEYS[mode])}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>
              </FormModalLayout>
            </form>
          </Modal>

          <Modal
            open={transferFrom !== null}
            onClose={() => setTransferFrom(null)}
            bodyClassName="px-0 pb-0"
            className="rounded-2xl sm:max-w-3xl"
          >
            <form
              onSubmit={(e) => {
                e.preventDefault()
                submitTransfer()
              }}
            >
              <FormModalLayout
                aside={{
                  icon: ArrowLeftRight,
                  title: t('formModal.transfer.title'),
                  description: t('formModal.transfer.description'),
                }}
                title={t('cardsTickets.transferTitle')}
                hint={transferFrom ? `${transferFrom.numero_unique} · ${supportDevise(transferFrom)}` : undefined}
                onClose={() => setTransferFrom(null)}
                footer={
                  <ModalFooter className="mt-0">
                    <Button type="button" variant="outline" onClick={() => setTransferFrom(null)}>
                      {t('common.cancel')}
                    </Button>
                    <Button type="submit">{t('cardsTickets.continue')}</Button>
                  </ModalFooter>
                }
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="grid gap-2">
                    <Label htmlFor="transfer-target">{t('cardsTickets.transferTarget')}</Label>
                    <Select
                      id="transfer-target"
                      value={transferTarget}
                      onChange={(e) => setTransferTarget(e.target.value)}
                      required
                    >
                      <option value="" disabled>
                        {t('cardsTickets.selectTarget')}
                      </option>
                      {cards
                        .filter((c) => c.id !== transferFrom?.id)
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.numero_unique} — {vehicleLabel(c)}
                          </option>
                        ))}
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="transfer-amount">
                      {t('cardsTickets.amount')} ({transferFrom ? supportDevise(transferFrom) : 'BIF'})
                    </Label>
                    <Input
                      id="transfer-amount"
                      type="number"
                      inputMode="numeric"
                      min="1"
                      required
                      value={transferAmount}
                      onChange={(e) => setTransferAmount(e.target.value)}
                    />
                  </div>
                </div>
              </FormModalLayout>
            </form>
          </Modal>

          <OtpDialog
            open={otpAction !== null}
            onClose={() => setOtpAction(null)}
            title={otpTitle}
            onConfirm={confirmOtp}
            confirmLabel={t('auth.confirm')}
          />
        </>
      )}

      <GenerateTicketDialog
        open={ticketOpen}
        onOpenChange={setTicketOpen}
        sourceCards={sourceCards}
        preselectedNumeroCarte={ticketCarte}
        mode={isParticulier ? 'particulier' : 'entreprise'}
        onCreated={(created) => {
          if (created) {
            setTicketView(toUiSupport(created, typesSupport, statutsSupport))
          }
        }}
      />

      <TicketDialogeu
        ticket={ticketView}
        devise={ticketView ? supportDevise(ticketView) : 'BIF'}
        onOpenChange={(open) => {
          if (!open) setTicketView(null)
        }}
      />

      <CarteDialogeu
        open={carteCommande !== null}
        onOpenChange={(open) => {
          if (!open) setCarteCommande(null)
        }}
        commande={carteCommande ?? undefined}
        refreshCommande={!isParticulier}
        titulaire={isParticulier ? titulaire : undefined}
        email={isParticulier ? user?.email ?? null : undefined}
        typesCarburant={isParticulier ? typesCarburant : undefined}
      />
    </div>
  )
}

/** Route entreprise : conserve le nom historique du composant exporté. */
export function EnterpriseSupportsPage() {
  return <ClientSupportsPage variant="entreprise" />
}

/** Route particulier : même composant, variante sans flotte ni actions mockées. */
export function ParticulierSupportsPage() {
  return <ClientSupportsPage variant="particulier" />
}
