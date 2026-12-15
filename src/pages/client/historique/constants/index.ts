// Constantes du module Transactions particulier.
import { ROUTE_PATHS } from '@/routes/routes'

export const myTransactionsModuleConfig = {
  key: 'particulier-transactions',
  basePath: ROUTE_PATHS.client.particulier.historique,
  permissionPrefix: 'transactions',
  defaultPageSize: 10,
} as const
