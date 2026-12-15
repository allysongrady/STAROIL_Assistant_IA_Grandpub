// Page de liste : le formulaire de création vit désormais sur sa propre route
// (`/incidents/nouveau`), sans wizard ni modale.
import { useClientType } from '@/hooks'
import { CustomerIncidentsPage } from './CustomerIncidentsPage'
import { EnterpriseIncidentsPage } from './EnterpriseIncidentsPage'

export function IncidentsPage() {
  const clientType = useClientType()
  return clientType === 'particulier' ? <CustomerIncidentsPage /> : <EnterpriseIncidentsPage />
}
