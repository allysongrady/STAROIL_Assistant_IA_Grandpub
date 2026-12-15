// Module Flotte : point d'entrée unique pour tous les profils client.
//
// Les onglets et les indicateurs sont pilotés par la variation du registre
// (`features` du module `flotte`) :
//   - entreprise / gestionnaire de flotte : véhicules, conducteurs,
//     affectations (les profils de consommation sont masqués de l'interface,
//     le code est conservé en commentaire) ;
//   - particulier : véhicules et tickets d'assistance.
// Les onglets non autorisés ne sont ni affichés ni montés (donc aucune requête
// vers une API interdite au profil).
import { useCallback, useMemo, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
// Profils de consommation masqué de l'interface (code conservé en commentaire).
// import { Car, ClipboardList, Link, Plus, Ticket, Truck, User } from 'lucide-react'
import { Car, Link, Plus, Ticket, Truck, User } from 'lucide-react'
import { PageHeader } from '@/components/common'
import { Button } from '@/components/ui/button'
import { KpiCard } from '@/components/ui/kpi-card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useClientPaths } from '@/hooks'
import { AffectationsPage } from './assignments/pages'
import { useAffectationList } from './assignments/hooks'
import { ConducteursPage } from './drivers/pages'
import { useConducteurList } from './drivers/hooks'
// Profils de consommation masqué de l'interface (code conservé en commentaire).
// import { ProfilsConsommationPage } from './profiles/consumption/pages'
// import { useProfilConsommationList } from './profiles/consumption/hooks'
import { TicketsPage } from './tickets/pages'
import { useTicketList } from './tickets/hooks'
import { VehiculesPage } from './vehicles/pages'
import { useVehiculeList } from './vehicles/hooks'

// Profils de consommation masqué de l'interface (code conservé en commentaire).
// const TOUTES = { page_size: 200 }

const CREATE_LABELS: Record<string, string> = {
  vehicules: 'Nouveau véhicule',
  conducteurs: 'Nouveau conducteur',
  affectations: 'Nouvelle affectation',
  tickets: 'Nouveau ticket',
}

/** Indicateurs du parc entreprise. */
function EnterpriseFleetKpis() {
  const vehiculesQuery = useVehiculeList({ est_actif: true, page_size: 1 })
  // Profils de consommation masqué de l'interface (code conservé en commentaire).
  // const vehiculesAllQuery = useVehiculeList(TOUTES)
  const conducteursQuery = useConducteurList({ est_actif: true, page_size: 1 })
  const affectationsQuery = useAffectationList({ est_principal: true, page_size: 1 })
  // Profils de consommation masqué de l'interface (code conservé en commentaire).
  // const profilsQuery = useProfilConsommationList({ est_actif: true, page_size: 1 })

  // Profils de consommation masqué de l'interface (code conservé en commentaire).
  // const sansProfil = useMemo(
  //   () => (vehiculesAllQuery.data?.results ?? []).filter((vehicule) => !vehicule.profil).length,
  //   [vehiculesAllQuery.data],
  // )

  const loading = [vehiculesQuery, conducteursQuery, affectationsQuery].some(
    (query) => query.isLoading,
  )
  const valeur = (count: number) => (loading ? '…' : count.toString())

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {/* Profils de consommation masqué de l'interface (code conservé en commentaire).
      hint={`${sansProfil} sans profil attribué`}
      */}
      <KpiCard
        label="Véhicules actifs"
        value={valeur(vehiculesQuery.data?.count ?? 0)}
        tone="brand"
        skeleton={loading}
        icon={<Truck className="size-5" aria-hidden="true" />}
      />
      <KpiCard
        label="Conducteurs actifs"
        value={valeur(conducteursQuery.data?.count ?? 0)}
        tone="secondary"
        skeleton={loading}
        icon={<User className="size-5" aria-hidden="true" />}
      />
      <KpiCard
        label="Affectations principales"
        value={valeur(affectationsQuery.data?.count ?? 0)}
        tone="brand"
        skeleton={loading}
        icon={<Link className="size-5" aria-hidden="true" />}
      />
      {/* Profils de consommation masqué de l'interface (code conservé en commentaire).
      <KpiCard
        label="Profils disponibles"
        value={valeur(profilsQuery.data?.count ?? 0)}
        tone="tertiary"
        skeleton={loading}
        icon={<ClipboardList className="size-5" aria-hidden="true" />}
      />
      */}
    </div>
  )
}

/** Indicateurs du parc particulier. */
function CustomerFleetKpis() {
  const vehiculesQuery = useVehiculeList({ est_actif: true, page_size: 1 })
  const ticketsQuery = useTicketList({ page_size: 1 })

  const ticketsSansVehicule = useMemo(
    () => (ticketsQuery.data?.results ?? []).filter((ticket) => !ticket.vehicule).length,
    [ticketsQuery.data],
  )

  const loading = vehiculesQuery.isLoading || ticketsQuery.isLoading
  const valeur = (count: number) => (loading ? '…' : count.toString())

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <KpiCard
        label="Véhicules actifs"
        value={valeur(vehiculesQuery.data?.count ?? 0)}
        tone="brand"
        skeleton={loading}
        icon={<Car className="size-5" aria-hidden="true" />}
      />
      <KpiCard
        label="Tickets total"
        value={valeur(ticketsQuery.data?.count ?? 0)}
        hint={`${ticketsSansVehicule} sans véhicule`}
        tone="secondary"
        skeleton={loading}
        icon={<Ticket className="size-5" aria-hidden="true" />}
      />
    </div>
  )
}

export function FlottePage() {
  const { moduleVariation } = useClientPaths()
  const features = moduleVariation('flotte').features ?? {}
  const showDrivers = features.drivers === true
  const showAssignments = features.assignments === true
  // Profils de consommation masqué de l'interface (code conservé en commentaire).
  // const showProfiles = features.profiles === true
  const showTickets = features.tickets === true
  const isCustomer = showTickets && !showDrivers

  const tabs = [
    { value: 'vehicules', label: 'Véhicules' },
    ...(showDrivers ? [{ value: 'conducteurs', label: 'Conducteurs' }] : []),
    ...(showAssignments ? [{ value: 'affectations', label: 'Affectations' }] : []),
    // Profils de consommation masqué de l'interface (code conservé en commentaire).
    // ...(showProfiles ? [{ value: 'profils', label: 'Profils conso.' }] : []),
    ...(showTickets ? [{ value: 'tickets', label: 'Tickets' }] : []),
  ]

  const [searchParams, setSearchParams] = useSearchParams()
  const requestedTab = searchParams.get('tab')
  const activeTab = tabs.some((tab) => tab.value === requestedTab) ? requestedTab! : 'vehicules'

  // L'action de création est portée par le header unique de la page (comme le
  // module commande) ; chaque onglet enregistre son propre handler de création.
  const createHandlerRef = useRef<() => void>(() => {})
  const registerCreate = useCallback((handler: () => void) => {
    createHandlerRef.current = handler
  }, [])
  const createLabel = CREATE_LABELS[activeTab]

  return (
    <div className="space-y-4 p-3">
      <PageHeader
        title="Flotte"
        subtitle={
          isCustomer
            ? 'Gérez vos véhicules et vos tickets'
            : 'Parc, conducteurs et affectations'
        }
        actions={
          createLabel ? (
            <Button onClick={() => createHandlerRef.current()} className="cursor-pointer">
              <Plus className="size-4" aria-hidden="true" />
              {createLabel}
            </Button>
          ) : undefined
        }
      />

      {isCustomer ? <CustomerFleetKpis /> : <EnterpriseFleetKpis />}

      <Tabs
        value={activeTab}
        defaultValue="vehicules"
        onValueChange={(tab) => {
          const nextParams = new URLSearchParams(searchParams)
          nextParams.set('tab', tab)
          setSearchParams(nextParams, { replace: true })
        }}
      >
        <TabsList>
          {tabs.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value}>
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="vehicules" className="[&>div]:p-0">
          <VehiculesPage registerCreate={registerCreate} />
        </TabsContent>
        {showDrivers && (
          <TabsContent value="conducteurs" className="[&>div]:p-0">
            <ConducteursPage registerCreate={registerCreate} />
          </TabsContent>
        )}
        {showAssignments && (
          <TabsContent value="affectations" className="[&>div]:p-0">
            <AffectationsPage registerCreate={registerCreate} />
          </TabsContent>
        )}
        {/* Profils de consommation masqué de l'interface (code conservé en commentaire).
        {showProfiles && (
          <TabsContent value="profils" className="[&>div]:p-0">
            <ProfilsConsommationPage />
          </TabsContent>
        )} */}
        {showTickets && (
          <TabsContent value="tickets" className="[&>div]:p-0">
            <TicketsPage registerCreate={registerCreate} />
          </TabsContent>
        )}
      </Tabs>
    </div>
  )
}
